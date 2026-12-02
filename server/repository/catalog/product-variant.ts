import "server-only";

import { and, asc, eq, gte, inArray, isNull, sql } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdProduct, mdProductVariant } from "@/server/db/schema";
import { isUuid } from "@/server/shared/uuid";

// md_product_variant
export type ProductVariant = typeof mdProductVariant.$inferSelect;
export type NewProductVariant = typeof mdProductVariant.$inferInsert;

export async function insertVariants(rows: NewProductVariant[], db: DbExecutor = getDb()): Promise<ProductVariant[]> {
  if (rows.length === 0) return [];
  return db.insert(mdProductVariant).values(rows).returning();
}

// Сагснаас хуучин slug id ирж болно — uuid биш id-г DB-д өгөхгүй.
export function listVariantsByProductIds(ids: string[], db: DbExecutor = getDb()): Promise<ProductVariant[]> {
  const valid = ids.filter(isUuid);
  if (valid.length === 0) return Promise.resolve([]);
  return db.select().from(mdProductVariant).where(inArray(mdProductVariant.productId, valid)).orderBy(asc(mdProductVariant.position));
}

export async function updateVariant(id: string, values: Partial<NewProductVariant>, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdProductVariant).set(values).where(eq(mdProductVariant.id, id));
}

export async function deleteVariants(ids: string[], db: DbExecutor = getDb()): Promise<void> {
  if (ids.length === 0) return;
  await db.delete(mdProductVariant).where(inArray(mdProductVariant.id, ids));
}

// Хүрэлцэх үед л хасна (зэрэг захиалгаас хамгаална). Хассан бол true.
export async function decreaseVariantStock(id: string, quantity: number, db: DbExecutor = getDb()): Promise<boolean> {
  const rows = await db
    .update(mdProductVariant)
    .set({ stock: sql`${mdProductVariant.stock} - ${quantity}` })
    .where(and(eq(mdProductVariant.id, id), gte(mdProductVariant.stock, quantity)))
    .returning({ id: mdProductVariant.id });
  return rows.length > 0;
}

export async function increaseVariantStock(id: string, quantity: number, db: DbExecutor = getDb()): Promise<void> {
  await db
    .update(mdProductVariant)
    .set({ stock: sql`${mdProductVariant.stock} + ${quantity}` })
    .where(eq(mdProductVariant.id, id));
}

// Өнгө бүрийг хэдэн бараа ашиглаж буй (active = харагдаж буй бараа, linked = устгасныг оруулсан — FK устгахад саад).
export function countProductsByColor(db: DbExecutor = getDb()): Promise<Array<{ colorId: string; active: number; linked: number }>> {
  return db
    .select({
      colorId: mdProductVariant.colorId,
      active: sql<number>`(count(distinct ${mdProduct.id}) filter (where ${and(isNull(mdProduct.deletedAt), eq(mdProduct.isActive, true))}))::int`,
      linked: sql<number>`count(distinct ${mdProduct.id})::int`,
    })
    .from(mdProductVariant)
    .innerJoin(mdProduct, eq(mdProduct.id, mdProductVariant.productId))
    .groupBy(mdProductVariant.colorId);
}
