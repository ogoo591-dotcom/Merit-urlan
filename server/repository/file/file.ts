import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { enumFileType, mdFile, type FileType } from "@/server/db/schema";
import { isUuid } from "@/server/shared/uuid";

// md_file
export type StoredFile = typeof mdFile.$inferSelect;
export type NewStoredFile = typeof mdFile.$inferInsert;

const typeIdOf = (code: FileType, db: DbExecutor) =>
  db.select({ id: enumFileType.id }).from(enumFileType).where(eq(enumFileType.code, code));

export async function insertFiles(rows: NewStoredFile[], db: DbExecutor = getDb()): Promise<StoredFile[]> {
  if (rows.length === 0) return [];
  return db.insert(mdFile).values(rows).returning();
}

// Сагснаас хуучин slug id ирж болно — uuid биш id-г DB-д өгөхгүй.
export function listFilesByProductIds(ids: string[], type: FileType, db: DbExecutor = getDb()): Promise<StoredFile[]> {
  const valid = ids.filter(isUuid);
  if (valid.length === 0) return Promise.resolve([]);
  return db
    .select()
    .from(mdFile)
    .where(and(inArray(mdFile.productId, valid), inArray(mdFile.typeId, typeIdOf(type, db))))
    .orderBy(asc(mdFile.position));
}

export function listFilesByCourseIds(ids: string[], type: FileType, db: DbExecutor = getDb()): Promise<StoredFile[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db
    .select()
    .from(mdFile)
    .where(and(inArray(mdFile.courseId, ids), inArray(mdFile.typeId, typeIdOf(type, db))))
    .orderBy(asc(mdFile.position));
}

export async function deleteFilesByCourse(courseId: string, type: FileType, db: DbExecutor = getDb()): Promise<void> {
  await db.delete(mdFile).where(and(eq(mdFile.courseId, courseId), inArray(mdFile.typeId, typeIdOf(type, db))));
}

export async function deleteFilesByProduct(productId: string, type: FileType, db: DbExecutor = getDb()): Promise<void> {
  await db.delete(mdFile).where(and(eq(mdFile.productId, productId), inArray(mdFile.typeId, typeIdOf(type, db))));
}
