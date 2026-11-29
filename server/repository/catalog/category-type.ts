import "server-only";

import { getDb, type DbExecutor } from "@/server/db/client";
import { enumCategoryType } from "@/server/db/schema";

// enum_category_type
export type CategoryType = typeof enumCategoryType.$inferSelect;
export type NewCategoryType = typeof enumCategoryType.$inferInsert;

export async function insertCategoryTypes(rows: NewCategoryType[], db: DbExecutor = getDb()): Promise<CategoryType[]> {
  if (rows.length === 0) return [];
  return db.insert(enumCategoryType).values(rows).returning();
}

export function listCategoryTypes(db: DbExecutor = getDb()): Promise<CategoryType[]> {
  return db.select().from(enumCategoryType);
}
