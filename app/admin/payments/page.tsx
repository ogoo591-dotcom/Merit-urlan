import { PaymentsTable } from "@/features/admin/components/payments-table";
import { PageHeader } from "@/features/admin/components/ui";
import { BANK } from "@/lib/site-config";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { getAdminPayments } from "@/server/services/payments/queries";
import { adminPaymentSorts, type PaymentStatus } from "@/types/payments";

const statuses: PaymentStatus[] = ["pending", "approved", "rejected"];

// Дансаар шилжүүлсэн төлбөрүүд. Банкны хуулгаас гүйлгээний утга (MU-XXXXXX), дүнг тулгаад баталгаажуулна.
export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  // status байхгүй бол "Шалгах", ?status=all бол бүгд.
  const status = params.status === "all" ? undefined : (statuses.find((item) => item === params.status) ?? "pending");
  const query = parseTableQuery(params, { sortable: adminPaymentSorts, defaultSort: { id: "createdAt", desc: true } });
  const { rows, total, counts } = await getAdminPayments(status, query);

  return (
    <div>
      <PageHeader
        title="Төлбөр"
        description={`${BANK.name} ${BANK.account} дансны хуулгаас гүйлгээний утга, дүнг тулгаад баталгаажуулна. Баталгаажмагц захиалга төлөгдөж, сургалт/схем нээгдэнэ.`}
      />
      <PaymentsTable rows={rows} total={total} query={query} status={status} counts={counts} />
    </div>
  );
}
