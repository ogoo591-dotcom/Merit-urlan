import "server-only";

import { randomUUID } from "node:crypto";

import * as inviteRepo from "@/server/repository/access/telegram-invite";
import * as userCourseRepo from "@/server/repository/access/user-course";
import * as courseRepo from "@/server/repository/course/course";
import * as courseOutcomeRepo from "@/server/repository/course/course-outcome";
import * as lessonRepo from "@/server/repository/course/lesson";
import * as fileRepo from "@/server/repository/file/file";
import * as fileTypeRepo from "@/server/repository/file/file-type";
import { transaction } from "@/server/repository/transaction";
import { isUuid } from "@/server/shared/uuid";
import { removeImages } from "@/server/storage/images";
import * as telegram from "@/server/telegram/client";
import type { ChatMemberUpdated } from "@/server/telegram/client";
import type { Course } from "@/types/courses";

// Сургалт засах (админ).

// Шинэ сургалтын id (uuid). Зургийн хавтас (courses/<id>/) нэрлэхэд хадгалахаас өмнө хэрэгтэй тул сервер урьдчилан үүсгэнэ.
export function newCourseId() {
  return randomUUID();
}

// course.images нь bucket доторх зам (эсвэл public/ доторх хуучин зам), эхнийх нь нүүр зураг. Хассан зургийг transaction-ий дараа устгана.
export async function saveCourse(course: Course, originalId?: string) {
  const [coverType, imageType] = await Promise.all([fileTypeRepo.findFileTypeId("COURSE_COVER"), fileTypeRepo.findFileTypeId("COURSE_IMAGE")]);
  if (!coverType || !imageType) throw new Error("Файлын төрөл олдсонгүй.");
  const before = originalId
    ? [...(await fileRepo.listFilesByCourseIds([originalId], "COURSE_COVER")), ...(await fileRepo.listFilesByCourseIds([originalId], "COURSE_IMAGE"))].map(
        (file) => file.path,
      )
    : [];

  await transaction(async (tx) => {
    const id = originalId ?? course.id;
    const values = {
      title: course.title,
      description: course.description,
      price: course.price,
      totalDuration: course.totalDuration,
      telegramUrl: course.telegramUrl || null,
      telegramChatId: course.telegramChatId || null,
    };
    if (originalId) {
      await courseRepo.updateCourse(id, values, tx);
    } else {
      if (await courseRepo.courseIdExists(id, tx)) throw new Error("Энэ ID-тай сургалт аль хэдийн байна.");
      await courseRepo.insertCourses([{ id, ...values }], tx);
    }

    const [cover, ...gallery] = course.images;
    await fileRepo.deleteFilesByCourse(id, "COURSE_COVER", tx);
    await fileRepo.deleteFilesByCourse(id, "COURSE_IMAGE", tx);
    await fileRepo.insertFiles(
      [
        ...(cover ? [{ typeId: coverType, courseId: id, path: cover, position: 0 }] : []),
        ...gallery.map((path, position) => ({ typeId: imageType, courseId: id, path, position })),
      ],
      tx,
    );
    await courseOutcomeRepo.deleteCourseOutcomesByCourse(id, tx);
    await courseOutcomeRepo.insertCourseOutcomes(course.outcomes.map((content, position) => ({ courseId: id, content, position })), tx);

    // Хуучин хичээлийн id-г хадгална (хэрэглэгчийн үзсэн явц, холбоос эвдрэхгүй); шинэ мөрийг нэмж, хасагдсаныг устгана.
    const existing = new Set((await lessonRepo.listAllLessonsByCourse(id, tx)).map((lesson) => lesson.id));
    const keep: string[] = [];
    for (const [index, lesson] of course.lessons.entries()) {
      const fields = {
        position: index + 1,
        title: lesson.title,
        duration: lesson.duration,
        isFree: lesson.isFree,
        videoUrl: lesson.isFree ? lesson.videoUrl : "",
        isActive: lesson.isActive,
      };
      if (isUuid(lesson.id) && existing.has(lesson.id)) {
        await lessonRepo.updateLesson(lesson.id, fields, tx);
        keep.push(lesson.id);
      } else {
        const [created] = await lessonRepo.insertLessons([{ courseId: id, ...fields }], tx);
        keep.push(created.id);
      }
    }
    await lessonRepo.deleteLessonsExcept(id, keep, tx);
  });
  await removeImages(before.filter((path) => !course.images.includes(path)));
}

export async function setCourseActive(id: string, isActive: boolean) {
  await courseRepo.setCourseActive(id, isActive);
}

// Худалдан авсан хүнтэй сургалтыг устгахгүй, нууна. Бусад үед мөрийг устгахгүй, deleted_at тэмдэглэнэ.
export async function deleteCourse(id: string) {
  const [sales] = await userCourseRepo.countUserCoursesByCourseIds([id]);
  if (sales?.sold) throw new Error("Худалдан авалттай сургалтыг устгах боломжгүй. Нуух хэрэгтэй.");
  await courseRepo.softDeleteCourse(id);
}

// ---- Telegram бот: нэг удаагийн линк, webhook, админы хасах/сэргээх ----

const inviteLifetimeMs = 15 * 60 * 1000;
const dailyInviteLimit = 3;

// «Telegram-д нэгдэх»: 1 хүн, 15 минутын линк. Хугацаа нь дуусаагүй, ашиглагдаагүй линк байвал түүнийгээ өгнө.
export async function createTelegramInvite(userId: string, courseId: string): Promise<{ url: string } | { error: string }> {
  if (!(await userCourseRepo.hasUserCourse(userId, courseId))) return { error: "Энэ сургалтыг худалдаж аваагүй байна." };
  const course = await courseRepo.findAdminCourse(courseId);
  const chatId = course?.telegramChatId;
  if (!chatId) return course?.telegramUrl ? { url: course.telegramUrl } : { error: "Telegram групп хараахан холбогдоогүй байна. Messenger-ээр холбогдоно уу." };

  const invites = await inviteRepo.listMemberInvites(userId, courseId);
  if (invites.some((invite) => invite.removedAt)) return { error: "Таны Telegram эрх хаагдсан байна. Messenger-ээр холбогдоно уу." };
  const now = Date.now();
  const unused = invites.find((invite) => invite.chatId === chatId && !invite.joinedAt && invite.expiresAt.getTime() - now > 60_000);
  if (unused) return { url: unused.inviteLink };
  if (invites.filter((invite) => invite.createdAt.getTime() > now - 86_400_000).length >= dailyInviteLimit) {
    return { error: `Өдөрт ${dailyInviteLimit} удаа линк авах боломжтой. Маргааш дахин оролдох эсвэл Messenger-ээр холбогдоно уу.` };
  }

  const expiresAt = new Date(now + inviteLifetimeMs);
  const link = await telegram.createInviteLink(chatId, { name: `merit ${userId.slice(-12)}`, expiresAt });
  await inviteRepo.insertInvite({ userId, courseId, chatId, inviteLink: link.invite_link, expiresAt });
  return { url: link.invite_link };
}

// Webhook (chat_member): манай линкээр орсон бол Telegram аккаунтыг хадгална; өөрөө өөр линкээр орсон бол гаргана.
// Админ гараар нэмсэн (from ≠ орсон хүн) бол хөндөхгүй. Зөвхөн сургалтад холбогдсон channel.
export async function handleTelegramMemberUpdate(update: ChatMemberUpdated) {
  const chatId = String(update.chat.id);
  const user = update.new_chat_member.user;
  const joined = ["member", "restricted"].includes(update.new_chat_member.status) && ["left", "kicked"].includes(update.old_chat_member.status);
  if (!joined || user.is_bot || !(await courseRepo.findCourseByTelegramChatId(chatId))) return;

  const invite = update.invite_link ? await inviteRepo.findInviteByLink(update.invite_link.invite_link) : null;
  if (invite && invite.chatId === chatId) {
    if (invite.removedAt) return telegram.banMember(chatId, user.id);
    const telegramName = [user.first_name, user.last_name].filter(Boolean).join(" ");
    return inviteRepo.markJoined(invite.id, { telegramUserId: user.id, telegramUsername: user.username ?? null, telegramName });
  }
  if (await inviteRepo.isRemovedTelegramUser(chatId, user.id)) return telegram.banMember(chatId, user.id);
  if (update.from.id !== user.id) return;
  console.warn(`Telegram: ${chatId}-д манай линкгүй орсон ${user.id}-г гаргав`);
  await telegram.kickMember(chatId, user.id);
}

// Админ «Хасах»: орсон бүх Telegram аккаунтыг ban, ашиглагдаагүй линкийг хүчингүй болгож, шинэ линк авахыг хаана.
export async function removeCourseMember(courseId: string, userId: string, adminId: string | null) {
  const invites = await inviteRepo.listMemberInvites(userId, courseId);
  const accounts = memberAccounts(invites);
  if (!accounts.length) throw new Error("Энэ хэрэглэгч Telegram-д ороогүй байна.");
  for (const account of accounts) await telegram.banMember(account.chatId, account.telegramUserId);
  const now = Date.now();
  for (const invite of invites.filter((item) => !item.joinedAt && item.expiresAt.getTime() > now)) {
    await telegram.revokeInviteLink(invite.chatId, invite.inviteLink).catch(() => undefined);
  }
  await inviteRepo.setMemberRemoved(userId, courseId, adminId);
}

export async function restoreCourseMember(courseId: string, userId: string) {
  const invites = await inviteRepo.listMemberInvites(userId, courseId);
  for (const account of memberAccounts(invites)) await telegram.unbanMember(account.chatId, account.telegramUserId);
  await inviteRepo.clearMemberRemoved(userId, courseId);
}

function memberAccounts(invites: inviteRepo.TelegramInvite[]) {
  const accounts = new Map<string, { chatId: string; telegramUserId: number }>();
  for (const { chatId, telegramUserId } of invites) {
    if (telegramUserId) accounts.set(`${chatId}:${telegramUserId}`, { chatId, telegramUserId });
  }
  return [...accounts.values()];
}
