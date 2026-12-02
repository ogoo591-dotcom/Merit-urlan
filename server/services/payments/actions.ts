"use server";

import { auth } from "@clerk/nextjs/server";

import { PATTERNS_OPEN } from "@/lib/site-config";
import { getCourse } from "@/server/services/courses/queries";
import { hasPendingPayment } from "@/server/services/payments/queries";
import { createPayment, isValidPaymentCode } from "@/server/services/payments/service";
import { getPattern } from "@/server/services/patterns/queries";
import { hasAccess, hasPatternAccess } from "@/server/services/purchases/queries";
import type { PurchaseResult } from "@/types/payments";

// "Төлбөр шилжүүлсэн" дарахад: хүлээгдэж буй төлбөр үүсгэж админд мэдэгдэнэ.
// Админ баталгаажуулмагц сургалт нээгдэнэ (service.ts → approvePayment).
export async function purchaseCourse(courseId: string, code: string): Promise<PurchaseResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Сургалт авахын тулд нэвтэрнэ үү." };
  if (!isValidPaymentCode(code)) return { ok: false, error: "Гүйлгээний утга буруу байна. Цонхыг хаагаад дахин оролдоно уу." };

  const course = await getCourse(courseId);
  if (!course) return { ok: false, error: "Сургалт олдсонгүй." };
  if (await hasAccess(userId, courseId)) return { ok: true };
  if (await hasPendingPayment(userId, "course", courseId)) return { ok: true, pending: true };

  try {
    await createPayment({ code, userId, amount: course.price, courses: [{ id: courseId, price: course.price }], patterns: [], summary: `Сургалт: ${course.title}` });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Төлбөр бүртгэхэд алдаа гарлаа." };
  }
  return { ok: true, pending: true };
}

// "Төлбөр шилжүүлсэн" дарахад: хүлээгдэж буй төлбөр үүсгэж админд мэдэгдэнэ.
// Админ баталгаажуулмагц схем нээгдэнэ (service.ts → approvePayment).
export async function purchasePattern(patternId: string, code: string): Promise<PurchaseResult> {
  if (!PATTERNS_OPEN) return { ok: false, error: "Схем заавар тун удахгүй нээгдэнэ." };
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Схем авахын тулд нэвтэрнэ үү." };
  if (!isValidPaymentCode(code)) return { ok: false, error: "Гүйлгээний утга буруу байна. Цонхыг хаагаад дахин оролдоно уу." };

  const pattern = await getPattern(patternId);
  if (!pattern) return { ok: false, error: "Схем олдсонгүй." };
  // Үнэгүй схемд төлбөр бүртгэхгүй: хэн ч шууд үзнэ.
  if (pattern.isFree || (await hasPatternAccess(userId, patternId))) return { ok: true };
  if (await hasPendingPayment(userId, "pattern", patternId)) return { ok: true, pending: true };

  try {
    await createPayment({ code, userId, amount: pattern.price, courses: [], patterns: [{ id: patternId, price: pattern.price }], summary: `Схем: ${pattern.name}` });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Төлбөр бүртгэхэд алдаа гарлаа." };
  }
  return { ok: true, pending: true };
}
