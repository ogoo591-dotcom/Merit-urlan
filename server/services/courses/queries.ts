import "server-only";

import { cache } from "react";

import { buildListing, type ListingFilters } from "@/server/listing";
import * as inviteRepo from "@/server/repository/access/telegram-invite";
import * as userCourseRepo from "@/server/repository/access/user-course";
import * as courseRepo from "@/server/repository/course/course";
import * as courseOutcomeRepo from "@/server/repository/course/course-outcome";
import * as lessonRepo from "@/server/repository/course/lesson";
import * as fileRepo from "@/server/repository/file/file";
import * as courseMemberReport from "@/server/repository/report/course-member";
import { isUuid } from "@/server/shared/uuid";
import { hasAccess } from "@/server/services/purchases/queries";
import { publicImageUrl } from "@/server/storage/images";
import { tableOffset, type Paged, type TableQuery } from "@/lib/table-query";
import {
  levelLabels,
  type AdminCourseMemberRow,
  type AdminCourseMemberSort,
  type AdminCourseRow,
  type AdminCourseSort,
  type Course,
  type CourseDetail,
  type CourseSummary,
  type TelegramAccess,
} from "@/types/courses";

// Сургалтын өгөгдөл. Client руу дамжих бүх зүйл videoUrl-гүй байна;
// видео линкийг зөвхөн getLessonVideo() (үнэгүй хичээл), Telegram-ийг getCourseTelegramAccess() (эрхтэй хэрэглэгч) буцаана.

const fallbackCover = "/Logo.png";

// md_course + зураг (md_file), үр дүн, сэдэв, хичээлийг Course хэлбэр рүү угсарна. admin = идэвхгүй хичээл ч хамт.
async function toCourses(rows: courseRepo.Course[], admin = false): Promise<Course[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [covers, images, outcomes, lessons] = await Promise.all([
    fileRepo.listFilesByCourseIds(ids, "COURSE_COVER"),
    fileRepo.listFilesByCourseIds(ids, "COURSE_IMAGE"),
    courseOutcomeRepo.listCourseOutcomesByCourseIds(ids),
    admin ? lessonRepo.listAllLessonsByCourse(ids[0]) : lessonRepo.listLessonsByCourseIds(ids),
  ]);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    images: [...covers, ...images].filter((file) => file.courseId === row.id).map((file) => publicImageUrl(file.path)),
    level: row.level,
    totalDuration: row.totalDuration,
    telegramUrl: row.telegramUrl ?? "",
    telegramChatId: row.telegramChatId ?? "",
    isActive: row.isActive,
    outcomes: outcomes.filter((outcome) => outcome.courseId === row.id).map((outcome) => outcome.content),
    lessons: lessons
      .filter((lesson) => lesson.courseId === row.id)
      .map(({ id, title, duration, isFree, videoUrl, isActive }) => ({ id, title, duration, isFree, videoUrl, isActive })),
  }));
}

const loadCourses = async () => toCourses(await courseRepo.listCourses());

async function loadCourse(id: string): Promise<Course | null> {
  const row = await courseRepo.findCourse(id);
  return row ? (await toCourses([row]))[0] : null;
}

function toSummary(course: Course): CourseSummary {
  const cover = course.images[0] ?? fallbackCover;
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    price: course.price,
    cover: { src: cover },
    images: course.images.length ? course.images : [cover],
    level: course.level,
    levelLabel: levelLabels[course.level],
    totalDuration: course.totalDuration,
    outcomes: course.outcomes,
    lessonCount: course.lessons.length,
    freeLessonCount: course.lessons.filter((lesson) => lesson.isFree).length,
    hasTelegram: Boolean(course.telegramChatId || course.telegramUrl),
  };
}

export async function getCourses(filter: { level?: string } = {}): Promise<CourseSummary[]> {
  return (await loadCourses()).filter((course) => !filter.level || course.level === filter.level).map(toSummary);
}

// Сургалтын жагсаалтын хуудас: зүүн самбарын ангилал нь сургалтын багц бүр (?package=<id>), түвшингүй.
export async function getCourseCatalog(filters: Omit<ListingFilters, "levels">) {
  const courses = (await loadCourses()).map(toSummary);
  return buildListing(courses, filters, {
    categoriesOf: (course) => [course.id],
    categoryLabel: (id) => courses.find((course) => course.id === id)?.title ?? id,
    levelLabels: {},
    textOf: (course) => `${course.title} ${course.description}`,
    nameOf: (course) => course.title,
  });
}

// generateMetadata ба хуудас нэг хүсэлтэд нэг л удаа уншина.
export const getCourse = cache(async (id: string): Promise<CourseDetail | null> => {
  const course = await loadCourse(id);
  if (!course) return null;
  return {
    ...toSummary(course),
    lessons: course.lessons.filter((lesson) => lesson.isFree).map(({ id: lessonId, title, duration, isFree }) => ({ id: lessonId, title, duration, isFree })),
  };
});

// Сайт дээр зөвхөн үнэгүй хичээл тоглогдоно (төлбөртэй нь Telegram-д). Бусад үед null.
export async function getLessonVideo(courseId: string, lessonId: string): Promise<string | null> {
  if (!isUuid(lessonId)) return null;
  const lesson = await lessonRepo.findLesson(courseId, lessonId);
  return lesson?.isFree ? lesson.videoUrl : null;
}

// Худалдаж авсан хэрэглэгчид л: бот холбогдсон бол товч (нэг удаагийн линк), эс бөгөөс сургалтын тогтмол линк.
export async function getCourseTelegramAccess(courseId: string, userId: string | null): Promise<TelegramAccess> {
  if (!userId || !(await hasAccess(userId, courseId))) return null;
  const course = await courseRepo.findAdminCourse(courseId);
  if (course?.telegramChatId) return { kind: "bot", courseId };
  return course?.telegramUrl ? { kind: "link", url: course.telegramUrl } : null;
}

export async function getCourseForAdmin(id: string): Promise<Course | null> {
  const row = await courseRepo.findAdminCourse(id);
  return row ? (await toCourses([row], true))[0] : null;
}

export async function getAdminCourses(query: TableQuery<AdminCourseSort>): Promise<Paged<AdminCourseRow>> {
  const { rows, total } = await courseRepo.listCoursesPage({
    search: query.q || undefined,
    sort: { column: query.sort.id, desc: query.sort.desc },
    limit: query.size,
    offset: tableOffset(query),
  });
  const ids = rows.map((row) => row.id);
  const [covers, lessons, sales] = await Promise.all([
    fileRepo.listFilesByCourseIds(ids, "COURSE_COVER"),
    lessonRepo.countLessonsByCourseIds(ids),
    userCourseRepo.countUserCoursesByCourseIds(ids),
  ]);
  return {
    total,
    rows: rows.map((row) => {
      const cover = covers.find((file) => file.courseId === row.id);
      const counts = lessons.find((item) => item.courseId === row.id);
      return {
        id: row.id,
        title: row.title,
        cover: cover ? publicImageUrl(cover.path) : fallbackCover,
        price: row.price,
        isActive: row.isActive,
        freeLessons: counts?.free ?? 0,
        telegramLessons: counts?.paid ?? 0,
        hasTelegram: !!(row.telegramUrl || row.telegramChatId),
        sold: sales.find((item) => item.courseId === row.id)?.sold ?? 0,
      };
    }),
  };
}

export async function countCourseSales(id: string): Promise<number> {
  return (await userCourseRepo.countUserCoursesByCourseIds([id]))[0]?.sold ?? 0;
}

// Админы «Гишүүд»: худалдаж авсан хэрэглэгч бүрийн Telegram төлөв (линкүүдээс).
export async function getCourseMembers(courseId: string, query: TableQuery<AdminCourseMemberSort>): Promise<Paged<AdminCourseMemberRow>> {
  const { rows, total } = await courseMemberReport.listCourseMembersPage({
    courseId,
    search: query.q || undefined,
    sort: { column: query.sort.id, desc: query.sort.desc },
    limit: query.size,
    offset: tableOffset(query),
  });
  const invites = await inviteRepo.listInvitesByCourseAndUsers(
    courseId,
    rows.map((row) => row.userId),
  );
  return {
    total,
    rows: rows.map((row) => {
      const own = invites.filter((invite) => invite.userId === row.userId);
      const joined = own.filter((invite) => invite.telegramUserId);
      const latest = joined[0];
      return {
        userId: row.userId,
        email: row.email,
        name: [row.lastName, row.firstName].filter(Boolean).join(" ") || row.name || "",
        phone: row.phone ?? "",
        purchasedAt: row.purchasedAt.toISOString(),
        status: own.some((invite) => invite.removedAt) ? "REMOVED" : latest ? "JOINED" : "NOT_JOINED",
        telegram: latest ? (latest.telegramUsername ? `@${latest.telegramUsername}` : latest.telegramName) : null,
        telegramAccounts: new Set(joined.map((invite) => invite.telegramUserId)).size,
      };
    }),
  };
}
