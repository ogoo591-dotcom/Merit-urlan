import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";

import { OrderHistoryTable } from "@/features/account/components/order-history-table";
import { parseTableQuery } from "@/lib/table-query";
import { getMyPaymentHistory } from "@/server/services/payments/queries";
import { accountPaymentSorts, type PaymentKind } from "@/types/payments";

export const metadata: Metadata = { title: "Захиалгын түүх | Merit Studio" };

const kinds: PaymentKind[] = ["order", "digital"];

// Бүх захиалга, төлбөрийн түүх (бараа, сургалт/схем). Идэвхтэй захиалга «Миний захиалгууд»-д.
export default async function AccountOrderHistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId } = await auth.protect();
  const params = await searchParams;
  const kind = kinds.find((item) => item === params.kind);
  const query = parseTableQuery(params, { sortable: accountPaymentSorts, defaultSort: { id: "createdAt", desc: true } });
  const { rows, total, counts } = await getMyPaymentHistory(userId, kind, query);

  return (
    <>
      <h1 className="sr-only">Захиалгын түүх</h1>
      <OrderHistoryTable rows={rows} total={total} query={query} kind={kind} counts={counts} />
    </>
  );
}
