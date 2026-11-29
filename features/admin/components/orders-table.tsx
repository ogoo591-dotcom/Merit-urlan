"use client";

import Link from "next/link";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { StatusPill } from "@/features/admin/components/ui";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { orderStatusLabel, orderStatuses, orderStatusTone, type Order, type OrderStatus } from "@/types/orders";
import { paymentStatusTone } from "@/types/payments";

const helper = createDataTableColumns<Order>();
const orderId = (order: Order) => String(order.id);

const columns = helper.columns([
  helper.accessor("id", {
    header: "№",
    cell: ({ getValue }) => (
      <Link href={`/admin/orders/${getValue()}`} className="font-semibold text-primary hover:underline">
        #{getValue()}
      </Link>
    ),
  }),
  helper.accessor("createdAt", {
    header: "Огноо",
    enableSorting: true,
    cell: ({ getValue }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(getValue())}</span>,
  }),
  helper.display({
    id: "customer",
    header: "Захиалагч",
    cell: ({ row }) => (
      <>
        {row.original.customer.name}
        <span className="block text-[11px] text-muted-foreground">{row.original.customer.phone}</span>
      </>
    ),
  }),
  helper.display({
    id: "items",
    header: "Бараа",
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.items.reduce((sum, line) => sum + line.quantity, 0)} ширхэг</span>,
  }),
  helper.accessor("status", {
    header: "Статус",
    cell: ({ row }) => {
      const { payment, status } = row.original;
      // Төлбөр шалгагдаагүй/татгалзсан бол захиалгын статусаас түрүүлж харуулна.
      if (payment.status === "pending" || payment.status === "rejected")
        return (
          <StatusPill className={paymentStatusTone[payment.status]}>Төлбөр: {payment.status === "pending" ? "шалгах" : "татгалзсан"}</StatusPill>
        );
      return <StatusPill className={orderStatusTone[status]}>{orderStatusLabel(status)}</StatusPill>;
    },
  }),
  helper.accessor("total", {
    header: "Дүн",
    enableSorting: true,
    meta: { className: "text-right" },
    cell: ({ getValue }) => <span className="font-semibold">{formatPrice(getValue())}</span>,
  }),
]);

export function OrdersTable({
  rows,
  total,
  query,
  status,
  counts,
}: {
  rows: Order[];
  total: number;
  query: TableQuery;
  status?: OrderStatus;
  counts: Partial<Record<OrderStatus, number>>;
}) {
  const all = Object.values(counts).reduce((sum, value) => sum + (value ?? 0), 0);
  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={orderId}
      emptyText="Захиалга алга"
      searchPlaceholder="Дугаар, нэр, утсаар хайх"
      tabs={{
        param: "status",
        label: "Статусаар шүүх",
        value: status,
        options: [{ label: "Бүгд", count: all }, ...orderStatuses.map((item) => ({ value: item.key, label: item.label, count: counts[item.key] ?? 0 }))],
      }}
      tableClassName="min-w-[720px]"
    />
  );
}
