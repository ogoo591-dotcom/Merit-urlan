"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/server/auth";
import { runAdminAction, runAdminForm } from "@/server/shared/admin-action";
import { errorMessage, lines, money, text } from "@/server/shared/form";
import { deleteCourse, newCourseId, removeCourseMember, restoreCourseMember, saveCourse, setCourseActive } from "@/server/services/courses/service";
import { getCourseForAdmin } from "@/server/services/courses/queries";
import {
  createImageUploadUrls,
  findMissingImages,
  imageContentTypes,
  imagePathFromUrl,
  isImagePathIn,
  removeImages,
  type ImageContentType,
  type SignedImageUpload,
} from "@/server/storage/images";
import { inspectChannel } from "@/server/telegram/client";
import type { Course } from "@/types/courses";
import type { FormState } from "@/types/forms";

const maxImages = 6;
const courseFolder = (id: string) => `courses/${id}`;

const isVideoUrl = (value: string) => /^https?:\/\/\S+$/.test(value);
const isTelegramUrl = (value: string) => /^https:\/\/(t\.me|telegram\.me)\/\S+$/.test(value);
const isTelegramChatId = (value: string) => /^-100\d{5,15}$/.test(value);

// Бот channel-д админ, линк үүсгэх + хасах эрхтэй эсэх. Алдаа бол текст, эс бөгөөс channel-ийн нэр.
async function verifyTelegramChannel(chatId: string): Promise<{ title: string } | { error: string }> {
  if (!isTelegramChatId(chatId)) return { error: "Channel ID -100… хэлбэртэй тоо байна." };
  try {
    const channel = await inspectChannel(chatId);
    if (!channel.canInvite || !channel.canRestrict) {
      return { error: `Бот «${channel.title}»-д админ боловч «Invite users via link», «Ban users» эрх хоёулаа хэрэгтэй.` };
    }
    return { title: channel.title };
  } catch (error) {
    return { error: `Channel-ийг шалгаж чадсангүй (${errorMessage(error, "Telegram алдаа")}). Ботыг channel-д админ болгосон эсэхийг шалгана уу.` };
  }
}

// Хадгалахын өмнө: сургалтын id-г тодорхойлж, шинэ зураг бүрт media bucket-ийн signed upload URL өгнө.
export async function prepareCourseImagesAction(input: {
  originalId?: string;
  contentTypes: string[];
}): Promise<{ id: string; uploads: SignedImageUpload[] } | { error: string }> {
  await requireAdmin();
  const contentTypes = input.contentTypes.filter((type): type is ImageContentType => type in imageContentTypes);
  if (!contentTypes.length || contentTypes.length !== input.contentTypes.length || contentTypes.length > maxImages) {
    return { error: `Зөвхөн JPG, PNG, WEBP зураг, ${maxImages} хүртэл оруулна.` };
  }
  try {
    const id = input.originalId ? (await getCourseForAdmin(input.originalId))?.id : newCourseId();
    if (!id) return { error: "Сургалт олдсонгүй." };
    return { id, uploads: await createImageUploadUrls(courseFolder(id), contentTypes) };
  } catch (error) {
    return { error: errorMessage(error, "Зураг хуулахад бэлтгэж чадсангүй.") };
  }
}

// Засах dialog нээхэд: видео линктэй бүтэн сургалт (зөвхөн админд).
export async function getCourseFormAction(id: string): Promise<Course | null> {
  await requireAdmin();
  return getCourseForAdmin(String(id));
}

// Хичээлийн мөрүүд: ижил индексээр lessonId / lessonTitle / lessonDuration / lessonVideo / lessonFree / lessonActive.
function parseLessons(formData: FormData): Course["lessons"] {
  const all = (name: string) => formData.getAll(name).map(String);
  const [ids, titles, durations, videos, free, active] = ["lessonId", "lessonTitle", "lessonDuration", "lessonVideo", "lessonFree", "lessonActive"].map(all);
  return titles.slice(0, 100).map((title, index) => ({
    id: (ids[index] ?? "").slice(0, 40),
    title: title.trim().slice(0, 160),
    duration: (durations[index] ?? "").trim().slice(0, 30),
    videoUrl: (videos[index] ?? "").trim().slice(0, 500),
    isFree: free[index] === "1",
    isActive: active[index] !== "0",
  }));
}

// Dialog-оос дуудна: амжилттай бол { ok: true } (dialog хаагдаж, runAdminForm cache шинэчилнэ). keepImages = үлдээх зургийн URL, uploadedImages = дөнгөж upload хийсэн зам.
export async function saveCourseAction(_state: FormState, formData: FormData): Promise<FormState> {
  const originalId = text(formData, "originalId", 100) || undefined;
  // Шинэ сургалтад id-г prepareCourseImagesAction өгнө (нүүр зураг заавал тул үргэлж байна).
  const id = originalId ?? text(formData, "id", 60);
  const uploadedRaw = formData.getAll("uploadedImages").map(String);
  const uploaded = uploadedRaw.filter((path) => isImagePathIn(courseFolder(id), path));

  const result = await runAdminForm(async () => {
    const title = text(formData, "title", 120);
    const price = money(formData, "price");
    const telegramUrl = text(formData, "telegramUrl", 300);
    const telegramChatId = text(formData, "telegramChatId", 30);
    const lessons = parseLessons(formData);

    if (!title) return "Сургалтын нэрийг оруулна уу.";
    if (!Number.isFinite(price) || price < 0) return "Үнэ буруу байна.";
    if (telegramUrl && !isTelegramUrl(telegramUrl)) return "Telegram линк https://t.me/… хэлбэртэй байна.";
    if (!lessons.length) return "Дор хаяж нэг хичээл нэмнэ үү.";
    const invalid = lessons.findIndex((lesson) => !lesson.title || (lesson.isFree && !isVideoUrl(lesson.videoUrl)));
    if (invalid !== -1) return `${invalid + 1}-р хичээлийн нэр, үнэгүй бол видео линкийг (https://…) оруулна уу.`;

    const existing = originalId ? await getCourseForAdmin(originalId) : null;
    if (originalId && !existing) return "Сургалт олдсонгүй.";
    if (telegramChatId && telegramChatId !== existing?.telegramChatId) {
      const channel = await verifyTelegramChannel(telegramChatId);
      if ("error" in channel) return channel.error;
    }
    // Үлдээх зураг нь тухайн сургалтынх, шинэ зураг манай өгсөн хавтаст, bucket-д байх ёстой.
    const kept = formData
      .getAll("keepImages")
      .map(String)
      .filter((url) => existing?.images.includes(url))
      .map(imagePathFromUrl);
    if (uploaded.length !== uploadedRaw.length) return "Зургийн мэдээлэл буруу байна. Дахин оролдоно уу.";
    if ((await findMissingImages(uploaded)).length) return "Зураг бүрэн хуулагдаагүй байна. Дахин оролдоно уу.";
    // Формын дараалал (cover эхэнд): imageOrder-т URL эсвэл шинэ зургийн индекс (new:0).
    const order = formData.getAll("imageOrder").map(String);
    const pick = (entry: string) => (entry.startsWith("new:") ? uploaded[Number(entry.slice(4))] : kept.find((path) => imagePathFromUrl(entry) === path));
    const images = [...new Set(order.map(pick).filter((path): path is string => !!path))].slice(0, maxImages);
    if (!images.length) return "Нүүр зураг оруулна уу.";

    await saveCourse(
      {
        id,
        title,
        description: text(formData, "description", 2000),
        price,
        images,
        level: existing?.level ?? "beginner",
        totalDuration: text(formData, "totalDuration", 40),
        telegramUrl,
        telegramChatId,
        isActive: existing?.isActive ?? true,
        outcomes: lines(text(formData, "outcomes", 4000)),
        lessons,
      },
      originalId,
    );
  });
  // Хадгалагдаагүй бол дөнгөж upload хийсэн зургийг устгана (result нь requireAdmin давсны дараа л ирнэ).
  if (result?.error) await removeImages(uploaded);
  return result ?? { ok: true };
}

export async function setCourseActiveAction(id: string, isActive: boolean) {
  await runAdminAction(() => setCourseActive(String(id), Boolean(isActive)), "/");
}

export async function deleteCourseAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await runAdminAction(() => (id ? deleteCourse(id) : Promise.resolve()), "/");
}

// Сургалтын маягтын «Шалгах» товч.
export async function checkTelegramChannelAction(chatId: string): Promise<{ title: string } | { error: string }> {
  await requireAdmin();
  return verifyTelegramChannel(String(chatId).trim());
}

// «Гишүүд» хуудасны ⋯ цэс: Telegram channel-ээс хасах / буцааж оруулах эрх өгөх.
export async function removeCourseMemberAction(courseId: string, userId: string): Promise<{ error?: string }> {
  return memberAction(courseId, (adminId) => removeCourseMember(String(courseId), String(userId), adminId));
}

export async function restoreCourseMemberAction(courseId: string, userId: string): Promise<{ error?: string }> {
  return memberAction(courseId, () => restoreCourseMember(String(courseId), String(userId)));
}

async function memberAction(courseId: string, handler: (adminId: string | null) => Promise<void>): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  try {
    await handler(admin.id ?? null);
  } catch (error) {
    return { error: errorMessage(error, "Telegram-д хандаж чадсангүй.") };
  }
  revalidatePath(`/admin/courses/${courseId}/members`);
  return {};
}
