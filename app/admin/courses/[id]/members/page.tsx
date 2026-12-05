import { notFound } from "next/navigation";

import { CourseMembersTable } from "@/features/admin/components/course-members-table";
import { PageHeader } from "@/features/admin/components/ui";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { getCourseForAdmin, getCourseMembers } from "@/server/services/courses/queries";
import { adminCourseMemberSorts } from "@/types/courses";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Сургалт худалдаж авсан хүмүүс ба Telegram channel-д орсон эсэх. Хасах/сэргээх нь бот channel ID-тай үед л.
export default async function AdminCourseMembersPage({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const course = await getCourseForAdmin(id);
  if (!course) notFound();
  const query = parseTableQuery(search, { sortable: adminCourseMemberSorts, defaultSort: { id: "createdAt", desc: true } });
  const { rows, total } = await getCourseMembers(course.id, query);

  return (
    <div>
      <PageHeader
        title={course.title}
        description={course.telegramChatId ? "Худалдаж авсан хүмүүс ба Telegram channel-ийн төлөв" : "Channel ID холбоогүй тул Telegram төлөв бүртгэгдэхгүй"}
      />
      <CourseMembersTable courseId={course.id} rows={rows} total={total} query={query} />
    </div>
  );
}
