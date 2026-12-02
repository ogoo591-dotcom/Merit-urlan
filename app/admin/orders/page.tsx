import { OrdersTable } from "@/features/admin/components/orders-table";
import { PageHeader } from "@/features/admin/components/ui";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { getAdminOrders } from "@/server/services/orders/queries";
import { adminOrderSorts, orderStatuses } from "@/types/orders";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = orderStatuses.find((item) => item.key === params.status)?.key;
  const query = parseTableQuery(params, { sortable: adminOrderSorts, defaultSort: { id: "createdAt", desc: true } });
  const { rows, total, counts } = await getAdminOrders(status, query);

  return (
    <div>
      <PageHeader title="Захиалгууд" description="Захиалга дээр дарж дэлгэрэнгүйг харах, статус солих" />
      <OrdersTable rows={rows} total={total} query={query} status={status} counts={counts} />
    </div>
  );
}
