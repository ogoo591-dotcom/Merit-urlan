import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";

import { OrdersList } from "@/features/account/components/orders-list";
import { PendingPayments, PurchasedCourses, PurchasedPatterns } from "@/features/account/components/purchased-items";
import { getCourse, getCourseTelegramAccess } from "@/server/services/courses/queries";
import type { CourseDetail } from "@/types/courses";
import { getOrdersByUser } from "@/server/services/orders/queries";
import { getPaymentsByUser } from "@/server/services/payments/queries";
import { getPattern } from "@/server/services/patterns/queries";
import type { PatternDetail } from "@/types/patterns";
import { getPurchasedCourseIds, getPurchasedPatternIds } from "@/server/services/purchases/queries";

export const metadata: Metadata = { title: "Миний захиалгууд | Merit Studio" };

const isPresent = <T,>(item: T | null): item is T => item !== null;

// Идэвхтэй зүйлс: хүргэгдээгүй захиалга (байхгүй бол хамгийн сүүлийнх), шалгагдаж буй төлбөр, эзэмшиж буй сургалт/схем.
// Бүх түүх (хүргэгдсэн, татгалзсан) — /account/order-history.
export default async function AccountOrdersPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { userId } = await auth.protect();
  const [orders, { new: newId }, courseIds, patternIds, payments] = await Promise.all([
    getOrdersByUser(userId),
    searchParams,
    getPurchasedCourseIds(userId),
    getPurchasedPatternIds(userId),
    getPaymentsByUser(userId),
  ]);
  // Барааны захиалгын төлбөрийн төлөв захиалгын карт дээр харагдана; энд зөвхөн сургалт/схемийн шалгагдаж буй төлбөр.
  const digitalPayments = payments.filter((payment) => !payment.orderId && payment.status === "pending");
  const activeOrders = orders.filter((order) => order.status !== "delivered" && order.payment.status !== "rejected");
  const shownOrders = activeOrders.length ? activeOrders : orders.slice(0, 1);
  const [courses, patterns] = await Promise.all([
    Promise.all(courseIds.map((id) => getCourse(id))).then((items) =>
      Promise.all(items.filter(isPresent<CourseDetail>).map(async (course) => ({ ...course, telegramAccess: await getCourseTelegramAccess(course.id, userId) }))),
    ),
    Promise.all(patternIds.map((id) => getPattern(id))).then((items) => items.filter(isPresent<PatternDetail>)),
  ]);

  return (
    <>
      <h1 className="sr-only">Миний захиалгууд</h1>

      <div className="space-y-12">
        <PendingPayments payments={digitalPayments} />
        <section>
          <h2 className="text-[16px] font-semibold text-[#2f2420]">{activeOrders.length || !orders.length ? `Бараа, материал (${activeOrders.length})` : "Сүүлийн захиалга"}</h2>
          <div className="mt-4">
            <OrdersList orders={shownOrders} newOrderId={Number(newId) || null} />
          </div>
        </section>
        <PurchasedCourses courses={courses} />
        <PurchasedPatterns patterns={patterns} />
        <div className="flex justify-center">
          <Link
            href="/account/order-history"
            className="inline-flex items-center rounded-full border border-[#e3d6cb] bg-white px-5 py-2.5 text-[12px] font-semibold text-[#2f2420] transition hover:border-[#a24456] hover:text-[#a24456]"
          >
            Захиалгын түүх
          </Link>
        </div>
      </div>
    </>
  );
}
