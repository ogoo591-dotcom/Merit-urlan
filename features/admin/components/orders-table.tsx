"use client";

import { Banknote, Check, ExternalLink, ListChecks, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusPill } from "@/features/admin/components/ui";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { changeOrderStatus } from "@/server/services/orders/admin-actions";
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
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Үйлдэл</span>,
    meta: { className: "w-0" },
    cell: ({ row }) => <OrderActions order={row.original} />,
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

// Мөрийн «⋯» цэс: дэлгэрэнгүй, төлөв солих (баталгаажуулж — захиалагчид мэдэгдэл очно), хүлээгдэж буй төлбөр рүү.
function OrderActions({ order }: { order: Order }) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState<OrderStatus | null>(null);

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Захиалга #${order.id} — үйлдэл`} />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48 text-[12px]">
          <DropdownMenuItem onClick={() => router.push(`/admin/orders/${order.id}`)}>
            <ExternalLink aria-hidden /> Дэлгэрэнгүй
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[12px]">
              <ListChecks aria-hidden /> Төлөв солих
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-44 text-[12px]">
              {orderStatuses.map((item) => (
                <DropdownMenuItem key={item.key} disabled={item.key === order.status} onClick={() => setNextStatus(item.key)}>
                  {item.key === order.status ? <Check aria-hidden /> : <span aria-hidden className="size-4" />}
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          {order.payment.status === "pending" ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push(`/admin/payments?q=${encodeURIComponent(order.payment.transactionId)}`)}>
                <Banknote aria-hidden /> Төлбөр шалгах
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        title={`#${order.id} захиалгыг «${nextStatus ? orderStatusLabel(nextStatus) : ""}» болгох уу?`}
        description="Захиалагчид мэдэгдэл очно."
        confirmLabel="Солих"
        confirmVariant="default"
        action={changeOrderStatus}
        fields={{ id: String(order.id), status: nextStatus ?? "" }}
        open={!!nextStatus}
        onOpenChange={(open) => !open && setNextStatus(null)}
      />
    </div>
  );
}
