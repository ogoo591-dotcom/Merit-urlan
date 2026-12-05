import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { LearnView } from "@/features/courses/components/learn-view";
import { getCourse, getCourseTelegramAccess, getLessonVideo } from "@/server/services/courses/queries";
import { hasPendingPayment } from "@/server/services/payments/queries";
import { hasAccess } from "@/server/services/purchases/queries";
import { showsTelegram, telegramLessonsLabel } from "@/types/courses";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ lesson?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const course = await getCourse((await params).id);
  return course ? { title: `${course.title} — хичээл | Merit Studio` } : {};
}

// Сайт дээр зөвхөн үнэгүй хичээлүүд. Төлбөртэй хичээлүүд Telegram группт — линк нь зөвхөн худалдаж авсан хэрэглэгчид.
export default async function LearnPage({ params, searchParams }: Props) {
  const [{ id }, { lesson }, { userId }] = await Promise.all([params, searchParams, auth()]);
  // Бие биеэсээ хамааралгүй тул зэрэг; видео нь хичээлээс хамаарна.
  const [course, owned, pending, telegramAccess] = await Promise.all([
    getCourse(id),
    hasAccess(userId, id),
    hasPendingPayment(userId, "course", id),
    getCourseTelegramAccess(id, userId),
  ]);
  if (!course) notFound();
  const paymentPending = !owned && pending;
  const current = course.lessons.find((item) => item.id === lesson) ?? course.lessons[0];
  if (!current) redirect(`/courses/${course.id}`);
  const videoUrl = await getLessonVideo(course.id, current.id);

  return (
    <>
      <main className="min-h-[calc(100svh-var(--header-h,130px))] bg-[#fcf6f0]">
        <LearnView
          course={{ id: course.id, title: course.title, price: course.price }}
          lessons={course.lessons.map((item) => ({ ...item, locked: false }))}
          currentId={current.id}
          videoUrl={videoUrl}
          telegramLabel={showsTelegram(course) ? telegramLessonsLabel(course) : null}
          telegramAccess={telegramAccess}
          owned={owned}
          paymentPending={paymentPending}
        />
      </main>
    </>
  );
}
