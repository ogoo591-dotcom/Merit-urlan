import "server-only";

import { and, asc, count, desc, eq, ilike, inArray, isNotNull, isNull, or } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { finPayment, mdUser } from "@/server/db/schema";
import { likeContains } from "@/server/shared/search";
import type { PaymentKind, PaymentStatus } from "@/types/payments";

// fin_payment
export type PaymentRow = typeof finPayment.$inferSelect;
export type NewPayment = typeof finPayment.$inferInsert;

export async function insertPayment(row: NewPayment, db: DbExecutor = getDb()): Promise<PaymentRow> {
  const [created] = await db.insert(finPayment).values(row).returning();
  return created;
}

export function listPayments(filter: { status?: PaymentStatus; userId?: string } = {}, db: DbExecutor = getDb()): Promise<PaymentRow[]> {
  return db
    .select()
    .from(finPayment)
    .where(
      and(
        filter.status ? eq(finPayment.status, filter.status) : undefined,
        filter.userId ? eq(finPayment.userId, filter.userId) : undefined,
      ),
    )
    .orderBy(desc(finPayment.createdAt));
}

export type PaymentSortColumn = "createdAt" | "amount";
const sortColumns = { createdAt: finPayment.createdAt, amount: finPayment.amount };

// Хайлт: гүйлгээний утга (MU-XXXXXX), захиалагчийн нэр, утас, тайлбар, хэрэглэгчийн нэр/имэйл.
function searchWhere(search?: string) {
  if (!search) return undefined;
  const pattern = likeContains(search);
  const users = getDb()
    .select({ id: mdUser.id })
    .from(mdUser)
    .where(or(ilike(mdUser.email, pattern), ilike(mdUser.name, pattern)));
  return or(
    ilike(finPayment.code, pattern),
    ilike(finPayment.customerName, pattern),
    ilike(finPayment.customerPhone, pattern),
    ilike(finPayment.summary, pattern),
    inArray(finPayment.userId, users),
  );
}

// order: барааны захиалгын төлбөр, digital: сургалт/схем (захиалгагүй).
const kindWhere = (kind?: PaymentKind) => (kind === "order" ? isNotNull(finPayment.orderId) : kind === "digital" ? isNull(finPayment.orderId) : undefined);

// Хүснэгтийн нэг хуудас + нийт тоо (админ: бүх хэрэглэгч, «Захиалгын түүх»: userId-аар).
export async function listPaymentsPage(
  filter: {
    status?: PaymentStatus;
    userId?: string;
    kind?: PaymentKind;
    search?: string;
    sort: { column: PaymentSortColumn; desc: boolean };
    limit: number;
    offset: number;
  },
  db: DbExecutor = getDb(),
): Promise<{ rows: PaymentRow[]; total: number }> {
  const where = and(
    filter.status ? eq(finPayment.status, filter.status) : undefined,
    filter.userId ? eq(finPayment.userId, filter.userId) : undefined,
    kindWhere(filter.kind),
    searchWhere(filter.search),
  );
  const column = sortColumns[filter.sort.column];
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(finPayment)
      .where(where)
      .orderBy(filter.sort.desc ? desc(column) : asc(column), desc(finPayment.createdAt))
      .limit(filter.limit)
      .offset(filter.offset),
    db.$count(finPayment, where),
  ]);
  return { rows, total };
}

// Статус бүрийн тоо (табын тоо) — хайлттай бол хайлтын үр дүнгээс.
export function countPaymentsPerStatus(search?: string, db: DbExecutor = getDb()): Promise<Array<{ status: PaymentStatus; count: number }>> {
  return db.select({ status: finPayment.status, count: count() }).from(finPayment).where(searchWhere(search)).groupBy(finPayment.status);
}

// Хэрэглэгчийн төлбөрийн тоо төрлөөр (табын тоо) — хайлттай бол хайлтын үр дүнгээс.
export function countUserPaymentsPerKind(userId: string, search?: string, db: DbExecutor = getDb()): Promise<Array<{ isOrder: boolean; count: number }>> {
  return db
    .select({ isOrder: isNotNull(finPayment.orderId).mapWith(Boolean), count: count() })
    .from(finPayment)
    .where(and(eq(finPayment.userId, userId), searchWhere(search)))
    .groupBy(isNotNull(finPayment.orderId));
}

export function listPaymentsByOrderIds(ids: number[], db: DbExecutor = getDb()): Promise<PaymentRow[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db.select().from(finPayment).where(inArray(finPayment.orderId, ids)).orderBy(desc(finPayment.createdAt));
}

export async function paymentCodeExists(code: string, db: DbExecutor = getDb()): Promise<boolean> {
  return (await db.$count(finPayment, eq(finPayment.code, code))) > 0;
}

// Данс бүрд бүртгэгдсэн төлбөрийн тоо (FK restrict — ашиглагдсан дансыг устгахгүй).
export function countPaymentsPerBankAccount(db: DbExecutor = getDb()): Promise<Array<{ bankAccountId: string | null; count: number }>> {
  return db
    .select({ bankAccountId: finPayment.bankAccountId, count: count() })
    .from(finPayment)
    .where(isNotNull(finPayment.bankAccountId))
    .groupBy(finPayment.bankAccountId);
}

export function countPaymentsByStatus(status: PaymentStatus, db: DbExecutor = getDb()): Promise<number> {
  return db.$count(finPayment, eq(finPayment.status, status));
}

// Зөвхөн pending төлөвтэйг шинэчилнэ (давхар баталгаажуулахаас хамгаална). Шинэчлэгдээгүй бол null.
export async function updatePendingPayment(id: string, values: Partial<NewPayment>, db: DbExecutor = getDb()): Promise<PaymentRow | null> {
  const [row] = await db
    .update(finPayment)
    .set(values)
    .where(and(eq(finPayment.id, id), eq(finPayment.status, "pending")))
    .returning();
  return row ?? null;
}
