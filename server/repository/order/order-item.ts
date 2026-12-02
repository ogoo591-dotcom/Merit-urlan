import "server-only";

import { asc, eq, inArray } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdOrderItem } from "@/server/db/schema";

// md_order_item
export type OrderItem = typeof mdOrderItem.$inferSelect;
export type NewOrderItem = typeof mdOrderItem.$inferInsert;

export async function insertOrderItems(rows: NewOrderItem[], db: DbExecutor = getDb()): Promise<OrderItem[]> {
  if (rows.length === 0) return [];
  return db.insert(mdOrderItem).values(rows).returning();
}

export function listItemsByOrderIds(ids: number[], db: DbExecutor = getDb()): Promise<OrderItem[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db.select().from(mdOrderItem).where(inArray(mdOrderItem.orderId, ids)).orderBy(asc(mdOrderItem.createdAt));
}

// Захиалгын мөрд хуулагдсан зургийн URL-уудаас аль нь ашиглагдаж байгааг (зураг устгахаас өмнө).
export async function listUsedImages(images: string[], db: DbExecutor = getDb()): Promise<string[]> {
  if (images.length === 0) return [];
  const rows = await db.selectDistinct({ image: mdOrderItem.image }).from(mdOrderItem).where(inArray(mdOrderItem.image, images));
  return rows.map((row) => row.image).filter((image): image is string => image !== null);
}

export function listItemsByOrder(orderId: number, db: DbExecutor = getDb()): Promise<OrderItem[]> {
  return db.select().from(mdOrderItem).where(eq(mdOrderItem.orderId, orderId));
}
