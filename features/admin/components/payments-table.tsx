"use client";

import { CircleCheck, CircleX, ExternalLink, MoreHorizontal } from "lucide-react";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusPill } from "@/features/admin/components/ui";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { approvePaymentAction, rejectPaymentAction } from "@/server/services/payments/admin-actions";
import { paymentStatusLabel, paymentStatusTone, type Payment, type PaymentStatus } from "@/types/payments";

const helper = createDataTableColumns<Payment>();
const paymentId = (payment: Payment) => payment.id;

const columns = helper.columns([
  helper.accessor("code", {
    header: "Гүйлгээний утга",
    cell: ({ row }) => (
      <div>
        <span className="font-mono text-[13px] font-semibold text-primary">{row.original.code}</span>
        {row.original.bankAccount ? (
          <span className="block text-[11px] whitespace-nowrap text-muted-foreground">
            {row.original.bankAccount.bankName} · {row.original.bankAccount.accountNumber}
          </span>
        ) : null}
      </div>
    ),
  }),
  helper.accessor("createdAt", {
    header: "Огноо",
    enableSorting: true,
    cell: ({ getValue }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(getValue())}</span>,
  }),
  helper.accessor("summary", {
    header: "Тайлбар",
    cell: ({ row }) => {
      const { orderId, summary, customer, user, userId } = row.original;
      return (
        <div className="min-w-[200px]">
          {orderId ? (
            <Link href={`/admin/orders/${orderId}`} className="font-medium text-primary hover:underline">
              {summary}
            </Link>
          ) : (
            <span className="font-medium">{summary}</span>
          )}
          <span className="block text-[11px] text-muted-foreground">
            {customer
              ? `${customer.name} · ${customer.phone}`
              : user
                ? [user.name, user.email].filter(Boolean).join(" · ")
                : `Хэрэглэгч: ${userId.slice(-8)}`}
          </span>
        </div>
      );
    },
  }),
  helper.accessor("amount", {
    header: "Дүн",
    enableSorting: true,
    meta: { className: "text-right" },
    cell: ({ getValue }) => <span className="font-semibold whitespace-nowrap">{formatPrice(getValue())}</span>,
  }),
  helper.accessor("status", {
    header: "Статус",
    cell: ({ getValue }) => <StatusPill className={paymentStatusTone[getValue()]}>{paymentStatusLabel[getValue()]}</StatusPill>,
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Үйлдэл</span>,
    meta: { className: "w-0" },
    cell: ({ row }) => <PaymentActions payment={row.original} />,
  }),
]);

const statusTabs: Array<{ value: PaymentStatus | "all"; label: string }> = [
  { value: "pending", label: "Шалгах" },
  { value: "approved", label: "Баталгаажсан" },
  { value: "rejected", label: "Татгалзсан" },
  { value: "all", label: "Бүгд" },
];

// Анхдагч таб нь "Шалгах" (URL-д status байхгүй), "Бүгд" нь ?status=all.
export function PaymentsTable({
  rows,
  total,
  query,
  status,
  counts,
}: {
  rows: Payment[];
  total: number;
  query: TableQuery;
  status?: PaymentStatus;
  counts: Partial<Record<PaymentStatus, number>>;
}) {
  const all = Object.values(counts).reduce((sum, value) => sum + (value ?? 0), 0);
  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={paymentId}
      emptyText={status === "pending" ? "Шалгах төлбөр алга" : "Төлбөр алга"}
      searchPlaceholder="Утга, нэр, утас, имэйлээр хайх"
      tabs={{
        param: "status",
        label: "Статусаар шүүх",
        value: status === "pending" ? undefined : (status ?? "all"),
        options: statusTabs.map((tab) => ({
          value: tab.value === "pending" ? undefined : tab.value,
          label: tab.label,
          count: tab.value === "all" ? all : (counts[tab.value] ?? 0),
        })),
      }}
      tableClassName="min-w-[860px]"
    />
  );
}

// Мөрийн «⋯» цэс: захиалга руу, хүлээгдэж буй бол баталгаажуулах / татгалзах (хоёулаа баталгаажуулах цонхтой).
function PaymentActions({ payment }: { payment: Payment }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);
  const pending = payment.status === "pending";
  if (!pending && !payment.orderId) return null;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${payment.code} — үйлдэл`} />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48 text-[12px]">
          {payment.orderId ? (
            <DropdownMenuItem onClick={() => router.push(`/admin/orders/${payment.orderId}`)}>
              <ExternalLink aria-hidden /> Захиалга харах
            </DropdownMenuItem>
          ) : null}
          {pending ? (
            <>
              <DropdownMenuItem onClick={() => setConfirm("approve")}>
                <CircleCheck aria-hidden className="text-[#2e7a43]" /> Баталгаажуулах
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setConfirm("reject")}>
                <CircleX aria-hidden /> Татгалзах
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        title={`${payment.code} — ${formatPrice(payment.amount)} баталгаажуулах уу?`}
        description="Дансны хуулгад гүйлгээний утга, дүн орсныг шалгасан уу? Баталгаажмагц захиалга төлөгдөж, сургалт/схем нээгдэнэ."
        confirmLabel="Баталгаажуулах"
        confirmVariant="default"
        action={approvePaymentAction}
        fields={{ id: payment.id }}
        open={confirm === "approve"}
        onOpenChange={(open) => !open && setConfirm(null)}
      />
      <ConfirmDialog
        title={`${payment.code} төлбөрөөс татгалзах уу?`}
        description="Захиалгын бараа үлдэгдэлд буцаж, хэрэглэгчид мэдэгдэл очно."
        confirmLabel="Татгалзах"
        action={rejectPaymentAction}
        fields={{ id: payment.id }}
        open={confirm === "reject"}
        onOpenChange={(open) => !open && setConfirm(null)}
      />
    </div>
  );
}
