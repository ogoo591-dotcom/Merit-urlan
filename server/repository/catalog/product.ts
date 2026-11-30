import "server-only";

import { and, asc, desc, eq, gte, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { getDb, type DbExecutor } from "@/server/db/client";
import { enumCategoryType, mdCategory, mdProduct } from "@/server/db/schema";
import { likeContains } from "@/server/shared/search";
import { isUuid } from "@/server/shared/uuid";
import type { ProductType } from "@/types/catalog";

// md_product
export type Product = typeof mdProduct.$inferSelect;
export type NewProduct = typeof mdProduct.$inferInsert;

const visible = and(isNull(mdProduct.deletedAt), eq(mdProduct.isActive, true));
// Админд нуусан (is_active = false) бараа ч харагдана, устгасан нь үгүй.
const notDeleted = isNull(mdProduct.deletedAt);

export async function insertProducts(rows: NewProduct[], db: DbExecutor = getDb()): Promise<Product[]> {
  if (rows.length === 0) return [];
  return db.insert(mdProduct).values(rows).returning();
}

export function countProducts(db: DbExecutor = getDb()): Promise<number> {
  return db.$count(mdProduct);
}

// Төрөл ангиллаас ирдэг тул тухайн төрлийн ангиллын id-ууд (subquery).
function categoryIdsOfType(type: ProductType, db: DbExecutor) {
  return db
    .select({ id: mdCategory.id })
    .from(mdCategory)
    .innerJoin(enumCategoryType, eq(enumCategoryType.id, mdCategory.typeId))
    .where(eq(enumCategoryType.code, type));
}

// Шинэ нь эхэндээ (mock-ийн unshift дараалалтай ижил).
export function listProducts(filter: { type?: ProductType } = {}, db: DbExecutor = getDb()): Promise<Product[]> {
  return db
    .select()
    .from(mdProduct)
    .where(and(visible, filter.type ? inArray(mdProduct.categoryId, categoryIdsOfType(filter.type, db)) : undefined))
    .orderBy(desc(mdProduct.createdAt), asc(mdProduct.id));
}

export type ProductSortColumn = "name" | "price" | "stock" | "createdAt";
const sortColumns = { name: mdProduct.name, price: mdProduct.price, stock: mdProduct.stock, createdAt: mdProduct.createdAt };

// Ангилал эсвэл эцэг ангиллын нэр нь хайлттай таарах ангиллын id-ууд (subquery).
function categoryIdsMatching(pattern: string, db: DbExecutor) {
  const parent = alias(mdCategory, "parent");
  return db
    .select({ id: mdCategory.id })
    .from(mdCategory)
    .leftJoin(parent, eq(parent.id, mdCategory.parentId))
    .where(or(ilike(mdCategory.name, pattern), ilike(parent.name, pattern)));
}

// Админы хүснэгтийн нэг хуудас + нийт тоо. Хайлт: барааны нэр эсвэл ангиллын нэр.
export async function listProductsPage(
  filter: { type?: ProductType; search?: string; sort: { column: ProductSortColumn; desc: boolean }; limit: number; offset: number },
  db: DbExecutor = getDb(),
): Promise<{ rows: Product[]; total: number }> {
  const pattern = filter.search ? likeContains(filter.search) : undefined;
  const where = and(
    notDeleted,
    filter.type ? inArray(mdProduct.categoryId, categoryIdsOfType(filter.type, db)) : undefined,
    pattern ? or(ilike(mdProduct.name, pattern), inArray(mdProduct.categoryId, categoryIdsMatching(pattern, db))) : undefined,
  );
  const column = sortColumns[filter.sort.column];
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(mdProduct)
      .where(where)
      .orderBy(filter.sort.desc ? desc(column) : asc(column), asc(mdProduct.id))
      .limit(filter.limit)
      .offset(filter.offset),
    db.$count(mdProduct, where),
  ]);
  return { rows, total };
}

// id нь uuid. Хуучин slug (сагс, хадгалсан бараа, хуучин линк) ирвэл DB алдаа биш, «олдсонгүй».
export async function findProduct(id: string, db: DbExecutor = getDb()): Promise<Product | null> {
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(mdProduct).where(and(eq(mdProduct.id, id), visible));
  return row ?? null;
}

export async function findAdminProduct(id: string, db: DbExecutor = getDb()): Promise<Product | null> {
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(mdProduct).where(and(eq(mdProduct.id, id), notDeleted));
  return row ?? null;
}

export function findProductsByIds(ids: string[], db: DbExecutor = getDb()): Promise<Product[]> {
  const valid = ids.filter(isUuid);
  if (valid.length === 0) return Promise.resolve([]);
  return db.select().from(mdProduct).where(and(inArray(mdProduct.id, valid), visible));
}

// Устгасан бараа ч гэсэн id-г эзэлсэн хэвээр (давхардлыг шалгахад).
export async function productIdExists(id: string, db: DbExecutor = getDb()): Promise<boolean> {
  if (!isUuid(id)) return false;
  return (await db.$count(mdProduct, eq(mdProduct.id, id))) > 0;
}

export async function updateProduct(id: string, values: Partial<NewProduct>, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdProduct).set(values).where(eq(mdProduct.id, id));
}

export async function softDeleteProduct(id: string, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdProduct).set({ deletedAt: new Date() }).where(eq(mdProduct.id, id));
}

// Хүрэлцэх үед л хасна (зэрэг захиалгаас хамгаална). Хассан бол true.
export async function decreaseStock(id: string, quantity: number, db: DbExecutor = getDb()): Promise<boolean> {
  const rows = await db
    .update(mdProduct)
    .set({ stock: sql`${mdProduct.stock} - ${quantity}` })
    .where(and(eq(mdProduct.id, id), gte(mdProduct.stock, quantity)))
    .returning({ id: mdProduct.id });
  return rows.length > 0;
}

export async function increaseStock(id: string, quantity: number, db: DbExecutor = getDb()): Promise<void> {
  await db
    .update(mdProduct)
    .set({ stock: sql`${mdProduct.stock} + ${quantity}` })
    .where(eq(mdProduct.id, id));
}

// Ангилал бүрийн барааны тоо: active = харагдаж буй, linked = устгасныг оруулсан (ангилал устгахад FK саад болно).
export function countProductsByCategory(db: DbExecutor = getDb()): Promise<Array<{ categoryId: string; active: number; linked: number }>> {
  return db
    .select({
      categoryId: mdProduct.categoryId,
      active: sql<number>`(count(*) filter (where ${visible}))::int`,
      linked: sql<number>`count(*)::int`,
    })
    .from(mdProduct)
    .groupBy(mdProduct.categoryId);
}

// Ангиллын гарал үүсэл солигдоход тэдгээр ангиллын барааных дагаж солигдоно.
export async function updateOriginByCategories(categoryIds: string[], originId: string, db: DbExecutor = getDb()): Promise<void> {
  if (categoryIds.length === 0) return;
  await db.update(mdProduct).set({ originId }).where(inArray(mdProduct.categoryId, categoryIds));
}

// Гарал үүсэл бүрийн барааны тоо (active = харагдаж буй, linked = устгасныг оруулсан — FK устгахад саад).
export function countProductsByOrigin(db: DbExecutor = getDb()): Promise<Array<{ originId: string | null; active: number; linked: number }>> {
  return db
    .select({
      originId: mdProduct.originId,
      active: sql<number>`(count(*) filter (where ${visible}))::int`,
      linked: sql<number>`count(*)::int`,
    })
    .from(mdProduct)
    .groupBy(mdProduct.originId);
}

// Брэнд бүрийн барааны тоо (active = харагдаж буй, linked = устгасныг оруулсан).
export function countProductsByBrand(db: DbExecutor = getDb()): Promise<Array<{ brandId: string | null; active: number; linked: number }>> {
  return db
    .select({
      brandId: mdProduct.brandId,
      active: sql<number>`(count(*) filter (where ${visible}))::int`,
      linked: sql<number>`count(*)::int`,
    })
    .from(mdProduct)
    .groupBy(mdProduct.brandId);
}

// Хувилбартай барааны stock = хувилбаруудын үлдэгдлийн нийлбэр (жагсаалт, «Дууссан», эрэмбэ үүгээр). Хувилбаргүй бол хөндөхгүй.
export async function syncStockFromVariants(productId: string, db: DbExecutor = getDb()): Promise<void> {
  await db
    .update(mdProduct)
    .set({ stock: sql`(select coalesce(sum(mpv.stock), 0)::int from md_product_variant mpv where mpv.product_id = ${productId})` })
    .where(and(eq(mdProduct.id, productId), sql`exists (select 1 from md_product_variant mpv where mpv.product_id = ${productId})`));
}
