import "server-only";

import { asc, eq, getTableColumns } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { enumCategoryType, mdCategory } from "@/server/db/schema";
import type { ProductType } from "@/types/catalog";

// md_category
export type Category = typeof mdCategory.$inferSelect;
export type CategoryWithType = Category & { typeCode: ProductType };
export type NewCategory = typeof mdCategory.$inferInsert;

export async function insertCategories(rows: NewCategory[], db: DbExecutor = getDb()): Promise<Category[]> {
  if (rows.length === 0) return [];
  return db.insert(mdCategory).values(rows).returning();
}

// Ангиллын мод жижиг тул бүгдийг төрлийн code-той нь нэг дор уншина.
export function listCategories(db: DbExecutor = getDb()): Promise<CategoryWithType[]> {
  return db
    .select({ ...getTableColumns(mdCategory), typeCode: enumCategoryType.code })
    .from(mdCategory)
    .innerJoin(enumCategoryType, eq(enumCategoryType.id, mdCategory.typeId))
    .orderBy(asc(mdCategory.position));
}
