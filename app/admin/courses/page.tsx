import { Plus } from "lucide-react";

import { CourseDialog } from "@/features/admin/components/course-dialog";
import { CoursesTable } from "@/features/admin/components/courses-table";
import { PageHeader } from "@/features/admin/components/ui";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { getAdminCourses } from "@/server/services/courses/queries";
import { adminCourseSorts } from "@/types/courses";

// Сургалт: сайт дээр үнэгүй хичээлүүд, төлбөртэй хичээлүүд сургалтын Telegram группт.
export default async function AdminCoursesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const query = parseTableQuery(await searchParams, { sortable: adminCourseSorts, defaultSort: { id: "createdAt", desc: true } });
  const { rows, total } = await getAdminCourses(query);

  return (
    <div>
      <PageHeader
        title="Сургалт"
        description="Сайт дээрх үнэгүй хичээл, төлбөртэй хичээлийн Telegram групп"
        action={
          <CourseDialog
            trigger={{
              children: (
                <>
                  <Plus aria-hidden /> Шинэ сургалт
                </>
              ),
            }}
          />
        }
      />
      <CoursesTable rows={rows} total={total} query={query} />
    </div>
  );
}
