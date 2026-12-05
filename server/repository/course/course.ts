import "server-only";

import { and, asc, desc, eq, ilike, isNull } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdCourse } from "@/server/db/schema";
import { likeContains } from "@/server/shared/search";

// md_course
export type Course = typeof mdCourse.$inferSelect;
export type NewCourse = typeof mdCourse.$inferInsert;

const visible = and(isNull(mdCourse.deletedAt), eq(mdCourse.isActive, true));
// Админд нуусан сургалт ч харагдана.
const notDeleted = isNull(mdCourse.deletedAt);

export async function insertCourses(rows: NewCourse[], db: DbExecutor = getDb()): Promise<Course[]> {
  if (rows.length === 0) return [];
  return db.insert(mdCourse).values(rows).returning();
}

export function listCourses(db: DbExecutor = getDb()): Promise<Course[]> {
  return db.select().from(mdCourse).where(visible).orderBy(asc(mdCourse.createdAt), asc(mdCourse.id));
}

export async function findCourse(id: string, db: DbExecutor = getDb()): Promise<Course | null> {
  const [row] = await db.select().from(mdCourse).where(and(eq(mdCourse.id, id), visible));
  return row ?? null;
}

export type CourseSortColumn = "title" | "price" | "createdAt";
const sortColumns = { title: mdCourse.title, price: mdCourse.price, createdAt: mdCourse.createdAt };

// Админы хүснэгтийн нэг хуудас + нийт тоо. Хайлт: сургалтын нэр.
export async function listCoursesPage(
  filter: { search?: string; sort: { column: CourseSortColumn; desc: boolean }; limit: number; offset: number },
  db: DbExecutor = getDb(),
): Promise<{ rows: Course[]; total: number }> {
  const where = and(notDeleted, filter.search ? ilike(mdCourse.title, likeContains(filter.search)) : undefined);
  const column = sortColumns[filter.sort.column];
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(mdCourse)
      .where(where)
      .orderBy(filter.sort.desc ? desc(column) : asc(column), asc(mdCourse.id))
      .limit(filter.limit)
      .offset(filter.offset),
    db.$count(mdCourse, where),
  ]);
  return { rows, total };
}

export async function findAdminCourse(id: string, db: DbExecutor = getDb()): Promise<Course | null> {
  const [row] = await db.select().from(mdCourse).where(and(eq(mdCourse.id, id), notDeleted));
  return row ?? null;
}

// Telegram webhook: бот-горимтой channel эсэх (устгагдаагүй сургалтад холбогдсон).
export async function findCourseByTelegramChatId(chatId: string, db: DbExecutor = getDb()): Promise<Course | null> {
  const [row] = await db.select().from(mdCourse).where(and(eq(mdCourse.telegramChatId, chatId), notDeleted)).limit(1);
  return row ?? null;
}

export async function courseIdExists(id: string, db: DbExecutor = getDb()): Promise<boolean> {
  return (await db.$count(mdCourse, eq(mdCourse.id, id))) > 0;
}

export async function updateCourse(id: string, values: Partial<NewCourse>, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdCourse).set(values).where(eq(mdCourse.id, id));
}

export async function setCourseActive(id: string, isActive: boolean, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdCourse).set({ isActive }).where(eq(mdCourse.id, id));
}

export async function softDeleteCourse(id: string, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdCourse).set({ deletedAt: new Date() }).where(eq(mdCourse.id, id));
}
