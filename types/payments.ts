// Төлбөрийн нийтлэг төрөл, туслах функцууд (client, server хоёуланд).
//
// УРСГАЛ (дансаар шилжүүлэх + админ баталгаажуулах):
// 1. Хэрэглэгч "Төлөх" дарахад данс, дүн, гүйлгээний утга (код) бүхий цонх гарна.
// 2. Дансаар шилжүүлээд "Төлбөр шилжүүлсэн" дарна → хүлээгдэж буй төлбөр үүсч, админд мэдэгдэл очно.
// 3. Админ /admin/payments хэсэгт банкны хуулгатай тулгаад "Баталгаажуулах" дарна →
//    захиалга төлөгдсөн болж, сургалт/схем нээгдэн, хэрэглэгчид мэдэгдэл очно.
// QPay merchant гэрээ хийгдсэний дараа 2-р алхмыг QPay invoice + callback-аар сольж, 3-р алхам автомат болно.

import type { OrderStatus } from "@/types/orders";

export type PaymentStatus = "pending" | "approved" | "rejected";

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: "Шалгагдаж байна",
  approved: "Баталгаажсан",
  rejected: "Татгалзсан",
};

// Админы төлбөрийн хүснэгтийн эрэмбэлэх баганууд.
export const adminPaymentSorts = ["createdAt", "amount"] as const;
export type AdminPaymentSort = (typeof adminPaymentSorts)[number];

// «Захиалгын түүх»: order = барааны захиалга, digital = сургалт/схем.
export type PaymentKind = "order" | "digital";
export const accountPaymentSorts = ["createdAt", "amount"] as const;
export type AccountPaymentSort = (typeof accountPaymentSorts)[number];
export type PaymentHistoryRow = Payment & { orderStatus?: OrderStatus };

export const paymentStatusTone: Record<PaymentStatus, string> = {
  pending: "bg-[#fdf0dc] text-[#9a6412]",
  approved: "bg-[#e3f2e6] text-[#2e7a43]",
  rejected: "bg-[#fbeaea] text-[#a33a3a]",
};

// Гүйлгээний утга: MU-XXXXXX (андуурагдах 0/O, 1/I үсэг ороогүй).
const codeAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const paymentCodePattern = /^MU-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;

export function newPaymentCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `MU-${[...bytes].map((byte) => codeAlphabet[byte % codeAlphabet.length]).join("")}`;
}

export type PaymentInvoice = { code: string; amount: number };

// Дансаар шилжүүлсэн төлбөр. Админ баталгаажуулсны дараа захиалга төлөгдөж, сургалт/схем нээгдэнэ.
export type Payment = {
  id: string;
  // Гүйлгээний утга (MU-XXXXXX) — банкны хуулгатай тулгахад ашиглана.
  code: string;
  userId: string;
  customer?: { name: string; phone: string };
  // Захиалгагүй (сургалт/схем) төлбөрт: md_user-ийн нэр, имэйл.
  user?: { name: string; email: string };
  amount: number;
  status: "pending" | "approved" | "rejected";
  orderId?: number;
  // Хэрэглэгч шилжүүлэх үед харагдаж байсан данс (хуучин төлбөрт байхгүй).
  bankAccount?: { bankName: string; accountNumber: string };
  courseIds: string[];
  patternIds: string[];
  // Админ, хэрэглэгчид харагдах товч тайлбар ("Захиалга #1023, Хүүхдийн багц").
  summary: string;
  createdAt: string;
  reviewedAt?: string;
};

// pending: админы шалгалтад хүлээгдэж буй төлбөр бүртгэгдсэн.
export type PurchaseResult = { ok: true; pending?: boolean } | { ok: false; error: string };
