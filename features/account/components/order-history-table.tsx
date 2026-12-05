"use client";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { formatDateTime, formatPrice } from "@/lib/format";
import { PATTERNS_OPEN } from "@/lib/site-config";
import type { TableQuery } from "@/lib/table-query";
import { orderStatusLabel, orderStatusTone } from "@/types/orders";
import { paymentStatusLabel, paymentStatusTone, type PaymentHistoryRow, type PaymentKind } from "@/types/payments";

const helper = createDataTableColumns<PaymentHistoryRow>();
const rowId = (row: PaymentHistoryRow) => row.id;
const pill = "inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap";

const columns = helper.columns([
  helper.accessor("createdAt", {
    header: "Огноо",
    enableSorting: true,
    cell: ({ getValue }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(getValue())}</span>,
  }),
  helper.accessor("summary", {
    header: "Тайлбар",
    cell: ({ row }) => (
      <div className="min-w-[200px]">
        <span className="font-medium">{row.original.summary}</span>
        <span className="block font-mono text-[11px] text-muted-foreground">{row.original.code}</span>
      </div>
    ),
  }),
  helper.accessor("amount", {
    header: "Дүн",
    enableSorting: true,
    meta: { className: "text-right" },
    cell: ({ getValue }) => <span className="font-semibold whitespace-nowrap">{formatPrice(getValue())}</span>,
  }),
  helper.accessor("status", {
    header: "Төлбөр",
    cell: ({ getValue }) => <span className={`${pill} ${paymentStatusTone[getValue()]}`}>{paymentStatusLabel[getValue()]}</span>,
  }),
  helper.accessor("orderStatus", {
    header: "Захиалга",
    cell: ({ getValue }) => {
      const status = getValue();
      return status ? <span className={`${pill} ${orderStatusTone[status]}`}>{orderStatusLabel(status)}</span> : <span className="text-muted-foreground">—</span>;
    },
  }),
]);

const kindTabs: Array<{ value?: PaymentKind; label: string; count: (counts: Record<PaymentKind | "all", number>) => number }> = [
  { label: "Бүгд", count: (counts) => counts.all },
  { value: "order", label: "Бараа, материал", count: (counts) => counts.order },
  { value: "digital", label: PATTERNS_OPEN ? "Сургалт, схем" : "Сургалт", count: (counts) => counts.digital },
];

// «Захиалгын түүх»: хэрэглэгчийн бүх төлбөр. Анхдагч таб «Бүгд» (URL-д kind байхгүй).
export function OrderHistoryTable({
  rows,
  total,
  query,
  kind,
  counts,
}: {
  rows: PaymentHistoryRow[];
  total: number;
  query: TableQuery;
  kind?: PaymentKind;
  counts: Record<PaymentKind | "all", number>;
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={rowId}
      emptyText="Захиалга алга"
      searchPlaceholder="Утга, тайлбараар хайх"
      tabs={{
        param: "kind",
        label: "Төрлөөр шүүх",
        value: kind,
        options: kindTabs.map((tab) => ({ value: tab.value, label: tab.label, count: tab.count(counts) })),
      }}
      tableClassName="min-w-[720px]"
      className="mt-0"
    />
  );
}
