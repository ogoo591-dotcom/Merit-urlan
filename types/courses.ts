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
  telegramChatId: string;
  isActive: boolean;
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
  outcomes: string[];
  lessonCount: number;
  freeLessonCount: number;
  // Бот (chat_id) эсвэл тогтмол линк тохируулсан эсэх — линк өөрөө client руу дамжихгүй.
  hasTelegram: boolean;
};

// lessons нь зөвхөн сайт дээр үзэх үнэгүй хичээлүүд (төлбөртэйн нэр client руу дамжихгүй).
export type CourseDetail = CourseSummary & { lessons: LessonInfo[] };

export const telegramLessonCount = (course: Pick<CourseSummary, "lessonCount" | "freeLessonCount">) => course.lessonCount - course.freeLessonCount;

// Telegram-ын хэсэг (нэгдэх товч / худалдаж авах) харагдах эсэх: Telegram тохируулсан, эсвэл төлбөртэй хичээл бүртгэлтэй
// (линкгүй бол «удахгүй» текст). Төлбөртэй хичээлийг сайтад заавал бүртгэхгүй.
export const showsTelegram = (course: Pick<CourseSummary, "lessonCount" | "freeLessonCount" | "hasTelegram">) =>
  course.hasTelegram || telegramLessonCount(course) > 0;

export function telegramLessonsLabel(course: Pick<CourseSummary, "lessonCount" | "freeLessonCount">) {
  const count = telegramLessonCount(course);
  return count > 0 ? `+${count} хичээл Telegram-д` : "Үлдсэн хичээлүүд Telegram-д";
}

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

// Худалдаж авсан хэрэглэгчийн Telegram руу орох арга: link = сургалтын тогтмол линк (хуучин),
// bot = «Telegram-д нэгдэх» дарахад бот тухайн хүнд нэг удаагийн линк үүсгэнэ (joinCourseTelegram).
export type TelegramAccess = { kind: "link"; url: string } | { kind: "bot"; courseId: string } | null;

// Админы «Гишүүд» хуудас (/admin/courses/[id]/members).
export const adminCourseMemberSorts = ["createdAt", "email"] as const;
export type AdminCourseMemberSort = (typeof adminCourseMemberSorts)[number];

export type CourseMemberStatus = "JOINED" | "NOT_JOINED" | "REMOVED";

export const courseMemberStatusLabels: Record<CourseMemberStatus, string> = {
  JOINED: "Орсон",
  NOT_JOINED: "Ороогүй",
  REMOVED: "Хасагдсан",
};

export type AdminCourseMemberRow = {
  userId: string;
  email: string;
  name: string;
  phone: string;
  purchasedAt: string;
  status: CourseMemberStatus;
  // Сүүлд орсон Telegram аккаунт (@username эсвэл нэр).
  telegram: string | null;
  // Нэг худалдан авалтаар орсон өөр өөр Telegram аккаунтын тоо (>1 бол линк хуваалцсан байж магадгүй).
  telegramAccounts: number;
};
