"use client";

import { ExternalLink, Mail, MailOpen, MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDateTime } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { cn } from "@/lib/utils";
import { setNotificationReadAction } from "@/server/services/notifications/admin-actions";
import type { AppNotification } from "@/types/notifications";

const helper = createDataTableColumns<AppNotification>();
const notificationId = (item: AppNotification) => item.id;

const columns = helper.columns([
  helper.accessor("message", {
    header: "Мэдэгдэл",
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", row.original.read ? "bg-transparent" : "bg-primary")} />
        <span className={cn(row.original.read ? "text-muted-foreground" : "font-semibold")}>{row.original.message}</span>
        {!row.original.read ? <span className="sr-only">(уншаагүй)</span> : null}
      </div>
    ),
  }),
  helper.accessor("createdAt", {
    header: "Огноо",
    enableSorting: true,
    cell: ({ getValue }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(getValue())}</span>,
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Үйлдэл</span>,
    meta: { className: "w-0" },
    cell: ({ row }) => <NotificationActions item={row.original} />,
  }),
]);

// Анхдагч таб нь «Бүгд», «Уншаагүй» нь ?filter=unread.
export function NotificationsTable({
  rows,
  total,
  query,
  unread,
  counts,
}: {
  rows: AppNotification[];
  total: number;
  query: TableQuery;
  unread: boolean;
  counts: { all: number; unread: number };
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={notificationId}
      emptyText={unread ? "Уншаагүй мэдэгдэл алга" : "Мэдэгдэл алга"}
      searchPlaceholder="Мэдэгдлээс хайх"
      tabs={{
        param: "filter",
        label: "Мэдэгдэл шүүх",
        value: unread ? "unread" : undefined,
        options: [
          { label: "Бүгд", count: counts.all },
          { value: "unread", label: "Уншаагүй", count: counts.unread },
        ],
      }}
      tableClassName="min-w-[640px]"
    />
  );
}

// Мөрийн «⋯» цэс: холбогдох хуудас руу (уншсан болгоод), уншсан/уншаагүй болгох.
function NotificationActions({ item }: { item: AppNotification }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const open = (href: string) =>
    startTransition(async () => {
      if (!item.read) await setNotificationReadAction(item.id, true);
      router.push(href);
    });

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Мэдэгдэл — үйлдэл" disabled={pending} />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48 text-[12px]">
          {item.href ? (
            <DropdownMenuItem onClick={() => open(item.href!)}>
              <ExternalLink aria-hidden /> Харах
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onClick={() => startTransition(() => setNotificationReadAction(item.id, !item.read))}>
            {item.read ? <Mail aria-hidden /> : <MailOpen aria-hidden />}
            {item.read ? "Уншаагүй болгох" : "Уншсан болгох"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
