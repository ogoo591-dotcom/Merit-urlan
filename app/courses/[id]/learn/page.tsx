import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { LearnView } from "@/features/courses/components/learn-view";
import { SiteHeader } from "@/components/layout/site-header";
import { getCourse, getCourseTelegramAccess, getLessonVideo } from "@/server/services/courses/queries";
import { hasPendingPayment } from "@/server/services/payments/queries";
import { hasAccess } from "@/server/services/purchases/queries";
import { telegramLessonCount } from "@/types/courses";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ lesson?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const course = await getCourse((await params).id);
  return course ? { title: `${course.title} — хичээл | Merit Studio` } : {};
}

// Сайт дээр зөвхөн үнэгүй хичээлүүд. Төлбөртэй хичээлүүд Telegram группт — линк нь зөвхөн худалдаж авсан хэрэглэгчид.
export default async function LearnPage({ params, searchParams }: Props) {
  const [{ id }, { lesson }] = await Promise.all([params, searchParams]);
  const course = await getCourse(id);
  if (!course) notFound();

  const { userId } = await auth();
  const owned = await hasAccess(userId, course.id);
  const paymentPending = !owned && (await hasPendingPayment(userId, "course", course.id));
  const current = course.lessons.find((item) => item.id === lesson) ?? course.lessons[0];
  if (!current) redirect(`/courses/${course.id}`);
  const [videoUrl, telegramAccess] = await Promise.all([getLessonVideo(course.id, current.id), owned ? getCourseTelegramAccess(course.id, userId) : null]);

  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100svh-var(--header-h,130px))] bg-[#fcf6f0]">
        <LearnView
          course={{ id: course.id, title: course.title, price: course.price }}
          lessons={course.lessons.map((item) => ({ ...item, locked: false }))}
          currentId={current.id}
          videoUrl={videoUrl}
          telegramLessons={telegramLessonCount(course)}
          telegramAccess={telegramAccess}
          owned={owned}
          paymentPending={paymentPending}
        />
      </main>
    </>
  );
}
