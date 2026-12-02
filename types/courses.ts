// Сургалтын төрлүүд (client, server хоёуланд). Client руу дамжих зүйл videoUrl-гүй; Course нь зөвхөн админ форм болон серверт.
// Сайт дээр зөвхөн үнэгүй хичээл үзэгдэнэ; төлбөртэй хичээлүүд сургалтын Telegram группт (худалдаж авсны дараа).

export type CourseLevel = "beginner" | "intermediate" | "advanced";

export type LessonInfo = { id: string; title: string; duration: string; isFree: boolean };

export type Lesson = LessonInfo & { videoUrl: string; isActive: boolean };

// Сан дахь бүтэн сургалт (видео линктэй). images[0] нь нүүр зураг.
export type Course = {
  id: string;
  title: string;
  description: string;
  price: number;
  images: string[];
  level: CourseLevel;
  totalDuration: string;
  telegramUrl: string;
  isActive: boolean;
  topics: string[];
  outcomes: string[];
  lessons: Lesson[];
};

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  price: number;
  cover: { src: string };
  // Нүүр зураг + нэмэлт зургууд (сургалтын хуудасны gallery).
  images: string[];
  level: CourseLevel;
  levelLabel: string;
  totalDuration: string;
  topics: string[];
  outcomes: string[];
  lessonCount: number;
  freeLessonCount: number;
};

// lessons нь зөвхөн сайт дээр үзэх үнэгүй хичээлүүд (төлбөртэйн нэр client руу дамжихгүй).
export type CourseDetail = CourseSummary & { lessons: LessonInfo[] };

export const telegramLessonCount = (course: Pick<CourseSummary, "lessonCount" | "freeLessonCount">) => course.lessonCount - course.freeLessonCount;

export const adminCourseSorts = ["title", "price", "createdAt"] as const;
export type AdminCourseSort = (typeof adminCourseSorts)[number];

export type AdminCourseRow = {
  id: string;
  title: string;
  cover: string;
  price: number;
  isActive: boolean;
  freeLessons: number;
  telegramLessons: number;
  hasTelegram: boolean;
  sold: number;
};

export const levelLabels: Record<CourseLevel, string> = {
  beginner: "Анхан шат",
  intermediate: "Дунд шат",
  advanced: "Ахисан шат",
};

export type DrawerCourse = { id: string; title: string; cover: string; price: number; lessonCount: number; freeLessonCount: number };

export function formatCoursePrice(value: number) {
  return `${value.toLocaleString("en-US")}₮`;
}
