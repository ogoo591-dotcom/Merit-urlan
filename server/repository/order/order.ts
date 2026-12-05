import "server-only";

import { and, asc, count, desc, eq, ilike, inArray, or } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdOrder } from "@/server/db/schema";
import { likeContains } from "@/server/shared/search";
import type { OrderStatus } from "@/types/orders";

// md_order
export type OrderRow = typeof mdOrder.$inferSelect;
export type NewOrder = typeof mdOrder.$inferInsert;

export async function insertOrder(row: NewOrder, db: DbExecutor = getDb()): Promise<OrderRow> {
  const [created] = await db.insert(mdOrder).values(row).returning();
  return created;
}

export function listOrders(filter: { userId?: string; status?: OrderStatus } = {}, db: DbExecutor = getDb()): Promise<OrderRow[]> {
  return db
    .select()
    .from(mdOrder)
    .where(
      and(filter.userId ? eq(mdOrder.userId, filter.userId) : undefined, filter.status ? eq(mdOrder.status, filter.status) : undefined),
    )
    .orderBy(desc(mdOrder.id));
}

export type OrderSortColumn = "createdAt" | "total";
const sortColumns = { createdAt: mdOrder.createdAt, total: mdOrder.total };

// Хайлт: захиалгын дугаар (#1023 эсвэл 1023), захиалагчийн нэр, утас.
function searchWhere(search?: string) {
  if (!search) return undefined;
  const pattern = likeContains(search);
  const id = /^#?\d{1,9}$/.test(search) ? Number(search.replace("#", "")) : undefined;
  return or(ilike(mdOrder.customerName, pattern), ilike(mdOrder.customerPhone, pattern), id !== undefined ? eq(mdOrder.id, id) : undefined);
}

// Админы хүснэгтийн нэг хуудас + нийт тоо.
export async function listOrdersPage(
  filter: { status?: OrderStatus; search?: string; sort: { column: OrderSortColumn; desc: boolean }; limit: number; offset: number },
  db: DbExecutor = getDb(),
): Promise<{ rows: OrderRow[]; total: number }> {
  const where = and(filter.status ? eq(mdOrder.status, filter.status) : undefined, searchWhere(filter.search));
  const column = sortColumns[filter.sort.column];
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(mdOrder)
      .where(where)
      .orderBy(filter.sort.desc ? desc(column) : asc(column), desc(mdOrder.id))
      .limit(filter.limit)
      .offset(filter.offset),
    db.$count(mdOrder, where),
  ]);
  return { rows, total };
}

// Статус бүрийн тоо (табын тоо) — хайлттай бол хайлтын үр дүнгээс.
export function countOrdersByStatus(search?: string, db: DbExecutor = getDb()): Promise<Array<{ status: OrderStatus; count: number }>> {
  return db.select({ status: mdOrder.status, count: count() }).from(mdOrder).where(searchWhere(search)).groupBy(mdOrder.status);
}

export function listOrdersByIds(ids: number[], db: DbExecutor = getDb()): Promise<OrderRow[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db.select().from(mdOrder).where(inArray(mdOrder.id, ids));
}

export async function findOrder(id: number, db: DbExecutor = getDb()): Promise<OrderRow | null> {
  const [row] = await db.select().from(mdOrder).where(eq(mdOrder.id, id));
  return row ?? null;
}

export async function updateOrder(id: number, values: Partial<NewOrder>, db: DbExecutor = getDb()): Promise<OrderRow | null> {
  const [row] = await db.update(mdOrder).set(values).where(eq(mdOrder.id, id)).returning();
  return row ?? null;
}
