import { PaymentsTable } from "@/features/admin/components/payments-table";
import { PageHeader } from "@/features/admin/components/ui";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { getAdminPayments } from "@/server/services/payments/queries";
import { getBankAccount } from "@/server/services/settings/queries";
import { adminPaymentSorts, type PaymentStatus } from "@/types/payments";

const statuses: PaymentStatus[] = ["pending", "approved", "rejected"];

// Дансаар шилжүүлсэн төлбөрүүд. Банкны хуулгаас гүйлгээний утга (MU-XXXXXX), дүнг тулгаад баталгаажуулна.
export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  // status байхгүй бол "Шалгах", ?status=all бол бүгд.
  const status = params.status === "all" ? undefined : (statuses.find((item) => item === params.status) ?? "pending");
  const query = parseTableQuery(params, { sortable: adminPaymentSorts, defaultSort: { id: "createdAt", desc: true } });
  const [{ rows, total, counts }, bank] = await Promise.all([getAdminPayments(status, query), getBankAccount()]);

  return (
    <div>
      <PageHeader
        title="Төлбөр"
        description={
          bank
            ? `${bank.bankName} ${bank.accountNumber} — хуулгаас гүйлгээний утга, дүнг тулгана`
            : "Төлбөр хүлээн авах данс тохируулаагүй — Тохиргоо цэснээс нэмнэ үү"
        }
      />
      <PaymentsTable rows={rows} total={total} query={query} status={status} counts={counts} />
    </div>
  );
}
