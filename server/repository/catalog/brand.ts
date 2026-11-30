import "server-only";

import { asc, eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdBrand } from "@/server/db/schema";

// md_brand
export type Brand = typeof mdBrand.$inferSelect;
export type NewBrand = typeof mdBrand.$inferInsert;

export async function insertBrands(rows: NewBrand[], db: DbExecutor = getDb()): Promise<Brand[]> {
  if (rows.length === 0) return [];
  return db.insert(mdBrand).values(rows).returning();
}

export function listBrands(db: DbExecutor = getDb()): Promise<Brand[]> {
  return db.select().from(mdBrand).orderBy(asc(mdBrand.name));
}

export async function updateBrand(id: string, values: Partial<NewBrand>, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdBrand).set(values).where(eq(mdBrand.id, id));
}

export async function deleteBrand(id: string, db: DbExecutor = getDb()): Promise<void> {
  await db.delete(mdBrand).where(eq(mdBrand.id, id));
}
