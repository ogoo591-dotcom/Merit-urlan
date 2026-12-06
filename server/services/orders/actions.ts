"use server";

import { auth } from "@clerk/nextjs/server";

import { getCourse } from "@/server/services/courses/queries";
import { validateCart } from "@/server/services/orders/service";
import { hasPendingPayment } from "@/server/services/payments/queries";
import { isValidPaymentCode, submitCheckout } from "@/server/services/payments/service";
import { hasAccess } from "@/server/services/purchases/queries";
import { getDeliveryFees } from "@/server/services/settings/queries";
import { deliveryChargeFor, isDeliveryOpen, type CartInput, type Order } from "@/types/orders";
import { cleanGeoPoint, deliveryAreas, isAimag } from "@/types/users";

const cleanCart = (cart: CartInput): CartInput =>
  (Array.isArray(cart) ? cart : [])
    .slice(0, 50)
    .map((item) => ({
      id: String(item.id).slice(0, 100),
      ...(item.variantId ? { variantId: String(item.variantId).slice(0, 60) } : {}),
      quantity: Math.floor(Number(item.quantity)),
    }));

const cleanCourses = (courses: string[] | undefined) =>
  [...new Set((Array.isArray(courses) ? courses : []).slice(0, 20).map((id) => String(id).slice(0, 100)))];

export type CourseCheckLine = { id: string; title: string; price: number };

// Сагсанд байгаа сургалтуудыг шалгана: байгаа эсэх, одоогийн үнэ, аль хэдийн авсан эсэх.
async function checkCourses(courseIds: string[], userId: string | null) {
  const lines: CourseCheckLine[] = [];
  const errors: string[] = [];
  for (const id of courseIds) {
    const course = await getCourse(id);
    if (!course) {
      errors.push("Сагсанд байгаа зарим сургалт олдсонгүй.");
      continue;
    }
    if (await hasAccess(userId, id)) {
      errors.push(`"${course.title}" сургалтыг та аль хэдийн авсан байна — сагснаас хасна уу.`);
      continue;
    }
    if (await hasPendingPayment(userId, "course", id)) {
      errors.push(`"${course.title}" сургалтын төлбөр шалгагдаж байна — сагснаас хасна уу.`);
      continue;
    }
    lines.push({ id, title: course.title, price: course.price });
  }
  return { lines, errors, total: lines.reduce((sum, line) => sum + line.price, 0) };
}

// Бараа + сургалтыг нэг дор шалгана (төлбөрөөс өмнө).
// deliveryFee: бараа байхгүй бол 0, бүс сонгоогүй эсвэл хаалттай бол null (нийтэд орохгүй).
// busDelivery: аймагт үнэ тавиагүй — 0₮, унааны хөлсийг хүлээн авагч төлнө.
export async function checkCart(cart: CartInput, courses: string[] = [], district = "") {
  const { userId } = await auth();
  const [products, courseCheck, fees] = await Promise.all([validateCart(cleanCart(cart)), checkCourses(cleanCourses(courses), userId), getDeliveryFees()]);
  const area = String(district);
  const open = products.lines.length > 0 && isDeliveryOpen(fees, area);
  const deliveryFee = !products.lines.length ? 0 : open ? deliveryChargeFor(fees, area) : null;
  return {
    lines: products.lines,
    courseLines: courseCheck.lines,
    errors: [...products.errors, ...courseCheck.errors],
    deliveryFee,
    busDelivery: open && fees[area] === null,
    total: products.total + courseCheck.total + (deliveryFee ?? 0),
  };
}

export type PlaceOrderResult = { ok: true; code: string; orderId?: number } | { ok: false; error: string };

// "Төлбөр шилжүүлсэн" дарахад: үнэ, үлдэгдлийг дахин тулгаж захиалга (үлдэгдэл нөөцөлнө) + хүлээгдэж буй төлбөрийг нэг transaction-д үүсгэнэ.
// Админ /admin/payments-д баталгаажуулмагц захиалга төлөгдөж, сургалт нээгдэнэ (server/services/payments/service.ts).
export async function placeOrder(input: {
  code: string;
  customer: Order["customer"];
  address: Order["address"];
  cart: CartInput;
  courses?: string[];
}): Promise<PlaceOrderResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Захиалахын тулд нэвтэрнэ үү." };
  if (!isValidPaymentCode(input.code)) return { ok: false, error: "Гүйлгээний утга буруу байна. Цонхыг хаагаад дахин оролдоно уу." };

  const customer = { name: String(input.customer?.name ?? "").trim().slice(0, 120), phone: String(input.customer?.phone ?? "").trim().slice(0, 20) };
  const district = String(input.address?.district ?? "").trim().slice(0, 60);
  const address = {
    district,
    khoroo: String(input.address?.khoroo ?? "").trim().slice(0, 40),
    detail: String(input.address?.detail ?? "").trim().slice(0, 400),
    // Орон нутагт унаанд тавьж өгөх тул цэг хадгалахгүй.
    location: isAimag(district) ? null : cleanGeoPoint(input.address?.location),
  };
  const cart = cleanCart(input.cart);
  const needsDelivery = cart.length > 0;
  if (!customer.name || !/^[0-9+\s-]{8,}$/.test(customer.phone) || (needsDelivery && (!deliveryAreas.includes(address.district) || !address.detail))) {
    return {
      ok: false,
      error: needsDelivery ? "Нэр, утас (8+ оронтой), хүргэлтийн хаягаа бүрэн бөглөнө үү." : "Нэр, утсаа (8+ оронтой) бөглөнө үү.",
    };
  }
  if (needsDelivery && !isDeliveryOpen(await getDeliveryFees(), address.district)) return { ok: false, error: "Энэ бүсэд хүргэлт одоогоор боломжгүй." };
  if (needsDelivery && !isAimag(address.district) && !address.location) return { ok: false, error: "Газрын зураг дээр байршлаа тэмдэглэнэ үү." };

  const [check, courseCheck] = await Promise.all([validateCart(cart), checkCourses(cleanCourses(input.courses), userId)]);
  const errors = [...check.errors, ...courseCheck.errors];
  if (errors.length || (!check.lines.length && !courseCheck.lines.length)) return { ok: false, error: errors[0] ?? "Сагс хоосон байна." };

  try {
    const { order } = await submitCheckout({
      code: input.code,
      userId,
      customer,
      address,
      cart: check.lines.length ? cart : [],
      courses: courseCheck.lines,
    });
    return { ok: true, code: input.code, orderId: order?.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Захиалга үүсгэхэд алдаа гарлаа." };
  }
}
