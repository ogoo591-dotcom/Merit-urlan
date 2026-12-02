import { CheckCheck } from "lucide-react";

import { FormSubmitButton } from "@/components/common/form-submit-button";
import { NotificationsTable } from "@/features/admin/components/notifications-table";
import { PageHeader } from "@/features/admin/components/ui";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { markAllAdminNotificationsRead } from "@/server/services/notifications/admin-actions";
import { getAdminNotificationsPage } from "@/server/services/notifications/queries";
import { adminNotificationSorts } from "@/types/notifications";

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const unread = params.filter === "unread";
  const query = parseTableQuery(params, { sortable: adminNotificationSorts, defaultSort: { id: "createdAt", desc: true } });
  const { rows, total, counts } = await getAdminNotificationsPage(unread, query);

  return (
    <div>
      <PageHeader
        title="Мэдэгдэл"
        description="Шинэ захиалга, төлбөр, санал хүсэлт"
        action={
          counts.unread ? (
            <form action={markAllAdminNotificationsRead}>
              <FormSubmitButton variant="outline" pendingText="Түр хүлээнэ үү…">
                <CheckCheck aria-hidden /> Бүгдийг уншсан болгох
              </FormSubmitButton>
            </form>
          ) : null
        }
      />
      <NotificationsTable rows={rows} total={total} query={query} unread={unread} counts={counts} />
    </div>
  );
}
