import "server-only";

import { buildListing, type ListingFilters } from "@/server/listing";
import * as userCourseRepo from "@/server/repository/access/user-course";
import * as courseRepo from "@/server/repository/course/course";
import * as courseOutcomeRepo from "@/server/repository/course/course-outcome";
import * as courseTopicRepo from "@/server/repository/course/course-topic";
import * as lessonRepo from "@/server/repository/course/lesson";
import * as fileRepo from "@/server/repository/file/file";
import { isUuid } from "@/server/shared/uuid";
import { hasAccess } from "@/server/services/purchases/queries";
import { publicImageUrl } from "@/server/storage/images";
import { tableOffset, type Paged, type TableQuery } from "@/lib/table-query";
import { levelLabels, type AdminCourseRow, type AdminCourseSort, type Course, type CourseDetail, type CourseSummary } from "@/types/courses";

// Сургалтын өгөгдөл. Client руу дамжих бүх зүйл videoUrl-гүй байна;
// видео линкийг зөвхөн getLessonVideo() (үнэгүй хичээл), Telegram линкийг getCourseTelegramLink() (эрхтэй хэрэглэгч) буцаана.

const fallbackCover = "/Logo.png";

// md_course + зураг (md_file), үр дүн, сэдэв, хичээлийг Course хэлбэр рүү угсарна. admin = идэвхгүй хичээл ч хамт.
async function toCourses(rows: courseRepo.Course[], admin = false): Promise<Course[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [covers, images, outcomes, topics, lessons] = await Promise.all([
    fileRepo.listFilesByCourseIds(ids, "COURSE_COVER"),
    fileRepo.listFilesByCourseIds(ids, "COURSE_IMAGE"),
    courseOutcomeRepo.listCourseOutcomesByCourseIds(ids),
    courseTopicRepo.listCourseTopicsByCourseIds(ids),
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
    isActive: row.isActive,
    topics: topics.filter((topic) => topic.courseId === row.id).map((topic) => topic.topic),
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
    topics: course.topics,
    outcomes: course.outcomes,
    lessonCount: course.lessons.length,
    freeLessonCount: course.lessons.filter((lesson) => lesson.isFree).length,
  };
}

export async function getCourses(filter: { level?: string; topic?: string } = {}): Promise<CourseSummary[]> {
  return (await loadCourses())
    .filter((course) => (!filter.level || course.level === filter.level) && (!filter.topic || course.topics.includes(filter.topic)))
    .map(toSummary);
}

const topicLabels: Record<string, string> = { kids: "Хүүхэд", "new-year": "Шинэ жил", "scarf-hat": "Ороолт малгай" };

// Сургалтын жагсаалтын хуудас: зүүн самбарын ангилал нь сургалтын багц бүр (?package=<id>), түвшингүй.
export async function getCourseCatalog(filters: Omit<ListingFilters, "levels">) {
  const courses = (await loadCourses()).map(toSummary);
  return buildListing(courses, filters, {
    categoriesOf: (course) => [course.id],
    categoryLabel: (id) => courses.find((course) => course.id === id)?.title ?? id,
    levelLabels: {},
    textOf: (course) => `${course.title} ${course.description} ${course.topics.map((topic) => topicLabels[topic] ?? topic).join(" ")}`,
    nameOf: (course) => course.title,
  });
}

export async function getCourse(id: string): Promise<CourseDetail | null> {
  const course = await loadCourse(id);
  if (!course) return null;
  return {
    ...toSummary(course),
    lessons: course.lessons.filter((lesson) => lesson.isFree).map(({ id: lessonId, title, duration, isFree }) => ({ id: lessonId, title, duration, isFree })),
  };
}

// Сайт дээр зөвхөн үнэгүй хичээл тоглогдоно (төлбөртэй нь Telegram-д). Бусад үед null.
export async function getLessonVideo(courseId: string, lessonId: string): Promise<string | null> {
  if (!isUuid(lessonId)) return null;
  const lesson = await lessonRepo.findLesson(courseId, lessonId);
  return lesson?.isFree ? lesson.videoUrl : null;
}

// Худалдаж авсан хэрэглэгчид л сургалтын Telegram линк. Бот холбогдоход хэрэглэгч бүрт нэг удаагийн линк болгон солино.
export async function getCourseTelegramLink(courseId: string, userId: string | null): Promise<string | null> {
  if (!userId || !(await hasAccess(userId, courseId))) return null;
  return (await courseRepo.findAdminCourse(courseId))?.telegramUrl || null;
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
        hasTelegram: !!row.telegramUrl,
        sold: sales.find((item) => item.courseId === row.id)?.sold ?? 0,
      };
    }),
  };
}

export async function countCourseSales(id: string): Promise<number> {
  return (await userCourseRepo.countUserCoursesByCourseIds([id]))[0]?.sold ?? 0;
}
