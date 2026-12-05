"use server";

import { auth } from "@clerk/nextjs/server";

import { getCourses } from "@/server/services/courses/queries";
import { createTelegramInvite } from "@/server/services/courses/service";
import type { DrawerCourse } from "@/types/courses";

// "☰ Бүгд" drawer-ийн "Сургалт" хэсэг: бүх сургалтын товч мэдээлэл (видео линкгүй).
export async function getDrawerCourses(): Promise<DrawerCourse[]> {
  return (await getCourses()).map((course) => ({
    id: course.id,
    title: course.title,
    cover: course.cover.src,
    price: course.price,
    lessonCount: course.lessonCount,
    freeLessonCount: course.freeLessonCount,
  }));
}

// «Telegram-д нэгдэх» (бот горим): худалдаж авсан хэрэглэгчид 1 хүн, 15 минутын линк.
export async function joinCourseTelegram(courseId: string): Promise<{ url: string } | { error: string }> {
  const { userId } = await auth();
  if (!userId) return { error: "Нэвтэрнэ үү." };
  try {
    return await createTelegramInvite(userId, String(courseId));
  } catch (error) {
    console.error("Telegram линк үүсгэхэд алдаа", error);
    return { error: "Линк үүсгэж чадсангүй. Түр хүлээгээд дахин оролдоно уу." };
  }
}
