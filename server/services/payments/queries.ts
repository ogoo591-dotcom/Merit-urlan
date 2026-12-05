import "server-only";

import { tableOffset, type Paged, type TableQuery } from "@/lib/table-query";
import * as bankAccountRepo from "@/server/repository/finance/bank-account";
import * as paymentRepo from "@/server/repository/finance/payment";
import * as paymentCourseRepo from "@/server/repository/finance/payment-course";
import * as paymentPatternRepo from "@/server/repository/finance/payment-pattern";
import * as orderRepo from "@/server/repository/order/order";
import * as userRepo from "@/server/repository/user/user";
import type { AccountPaymentSort, AdminPaymentSort, Payment, PaymentHistoryRow, PaymentKind, PaymentStatus } from "@/types/payments";

// Төлбөр унших. fin_payment + нээгдэх сургалт/схемийг Payment хэлбэр рүү угсарна.

async function toPayments(rows: paymentRepo.PaymentRow[]): Promise<Payment[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const userIds = [...new Set(rows.filter((row) => !row.customerName).map((row) => row.userId))];
  const bankAccountIds = [...new Set(rows.flatMap((row) => (row.bankAccountId ? [row.bankAccountId] : [])))];
  const [courses, patterns, users, bankAccounts] = await Promise.all([
    paymentCourseRepo.listPaymentCoursesByPaymentIds(ids),
    paymentPatternRepo.listPaymentPatternsByPaymentIds(ids),
    userRepo.listUsersByIds(userIds),
    bankAccountRepo.listBankAccountsByIds(bankAccountIds),
  ]);
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    userId: row.userId,
    ...(row.customerName ? { customer: { name: row.customerName, phone: row.customerPhone ?? "" } } : {}),
    ...userInfo(users.find((user) => user.id === row.userId)),
    amount: row.amount,
    status: row.status,
    ...(row.orderId !== null ? { orderId: row.orderId } : {}),
    ...bankAccountInfo(bankAccounts.find((account) => account.id === row.bankAccountId)),
    courseIds: courses.filter((item) => item.paymentId === row.id).map((item) => item.courseId),
    patternIds: patterns.filter((item) => item.paymentId === row.id).map((item) => item.patternId),
    summary: row.summary,
    createdAt: row.createdAt.toISOString(),
    ...(row.reviewedAt ? { reviewedAt: row.reviewedAt.toISOString() } : {}),
  }));
}

function bankAccountInfo(account?: bankAccountRepo.BankAccountRow) {
  return account ? { bankAccount: { bankName: account.bankName, accountNumber: account.accountNumber } } : {};
}

function userInfo(user?: userRepo.User) {
  return user ? { user: { name: user.name ?? "", email: user.email } } : {};
}

// Админы хүснэгт: нэг хуудас + статус бүрийн тоо (табууд).
export async function getAdminPayments(
  status: PaymentStatus | undefined,
  query: TableQuery<AdminPaymentSort>,
): Promise<Paged<Payment> & { counts: Partial<Record<PaymentStatus, number>> }> {
  const search = query.q || undefined;
  const [{ rows, total }, counts] = await Promise.all([
    paymentRepo.listPaymentsPage({ status, search, sort: { column: query.sort.id, desc: query.sort.desc }, limit: query.size, offset: tableOffset(query) }),
    paymentRepo.countPaymentsPerStatus(search),
  ]);
  return { rows: await toPayments(rows), total, counts: Object.fromEntries(counts.map((item) => [item.status, item.count])) };
}

// «Захиалгын түүх»: хэрэглэгчийн бүх төлбөр (бараа, сургалт/схем) хуудсаар + барааных бол захиалгын төлөв.
export async function getMyPaymentHistory(
  userId: string,
  kind: PaymentKind | undefined,
  query: TableQuery<AccountPaymentSort>,
): Promise<Paged<PaymentHistoryRow> & { counts: Record<PaymentKind | "all", number> }> {
  const search = query.q || undefined;
  const [{ rows, total }, perKind] = await Promise.all([
    paymentRepo.listPaymentsPage({ userId, kind, search, sort: { column: query.sort.id, desc: query.sort.desc }, limit: query.size, offset: tableOffset(query) }),
    paymentRepo.countUserPaymentsPerKind(userId, search),
  ]);
  const orderIds = rows.flatMap((row) => (row.orderId !== null ? [row.orderId] : []));
  const [payments, orders] = await Promise.all([toPayments(rows), orderRepo.listOrdersByIds(orderIds)]);
  const order = perKind.find((item) => item.isOrder)?.count ?? 0;
  const digital = perKind.find((item) => !item.isOrder)?.count ?? 0;
  return {
    rows: payments.map((payment) => ({ ...payment, orderStatus: orders.find((item) => item.id === payment.orderId)?.status })),
    total,
    counts: { all: order + digital, order, digital },
  };
}

export async function getPaymentsByUser(userId: string): Promise<Payment[]> {
  return toPayments(await paymentRepo.listPayments({ userId }));
}

export function countPendingPayments(): Promise<number> {
  return paymentRepo.countPaymentsByStatus("pending");
}

// Энэ сургалт/схемийн төлбөр админы шалгалтад хүлээгдэж байгаа эсэх.
export async function hasPendingPayment(userId: string | null, kind: "course" | "pattern", itemId: string) {
  if (!userId) return false;
  return kind === "course"
    ? paymentCourseRepo.hasPendingCoursePayment(userId, itemId)
    : paymentPatternRepo.hasPendingPatternPayment(userId, itemId);
}
