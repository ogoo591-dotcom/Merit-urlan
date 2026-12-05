"use client";

import { MoreHorizontal, RotateCcw, TriangleAlert, UserX } from "lucide-react";
import { useState, useTransition } from "react";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusPill } from "@/features/admin/components/ui";
import { formatDateTime } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { removeCourseMemberAction, restoreCourseMemberAction } from "@/server/services/courses/admin-actions";
import { courseMemberStatusLabels, type AdminCourseMemberRow, type CourseMemberStatus } from "@/types/courses";

const statusTone: Record<CourseMemberStatus, string> = {
  JOINED: "bg-[#e3f2e6] text-[#2e7a43]",
  NOT_JOINED: "bg-[#efe9e4] text-[#7a6b63]",
  REMOVED: "bg-[#fbeaea] text-[#a33a3a]",
};

const helper = createDataTableColumns<AdminCourseMemberRow>();
const memberId = (member: AdminCourseMemberRow) => member.userId;

function buildColumns(courseId: string) {
  return helper.columns([
    helper.accessor("email", {
      header: "Хэрэглэгч",
      enableSorting: true,
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.original.name || row.original.email}</p>
          {row.original.name ? <p className="truncate text-[11px] text-muted-foreground">{row.original.email}</p> : null}
        </div>
      ),
    }),
    helper.accessor("phone", { header: "Утас", cell: ({ getValue }) => getValue() || "—" }),
    helper.accessor("purchasedAt", {
      id: "createdAt",
      header: "Худалдаж авсан",
      enableSorting: true,
      cell: ({ getValue }) => <span className="whitespace-nowrap">{formatDateTime(getValue())}</span>,
    }),
    helper.display({
      id: "telegram",
      header: "Telegram",
      cell: ({ row }) => {
        const { status, telegram, telegramAccounts } = row.original;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill className={statusTone[status]}>{courseMemberStatusLabels[status]}</StatusPill>
            {telegram ? <span className="text-muted-foreground">{telegram}</span> : null}
            {telegramAccounts > 1 ? (
              <span title="Нэг худалдан авалтаар өөр өөр Telegram аккаунт орсон" className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8a5a00]">
                <TriangleAlert aria-hidden className="size-3.5" /> {telegramAccounts} аккаунт
              </span>
            ) : null}
          </div>
        );
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">Үйлдэл</span>,
      meta: { className: "w-0" },
      cell: ({ row }) => <MemberActions courseId={courseId} member={row.original} />,
    }),
  ]);
}

export function CourseMembersTable({ courseId, rows, total, query }: { courseId: string; rows: AdminCourseMemberRow[]; total: number; query: TableQuery }) {
  const [columns] = useState(() => buildColumns(courseId));
  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={memberId}
      emptyText="Худалдаж авсан хүн алга"
      searchPlaceholder="Имэйл, нэр, утсаар хайх"
      tableClassName="min-w-[720px]"
    />
  );
}

// «⋯»: Хасах (баталгаажуулна) — Telegram-д орсон үед л; хасагдсаныг Сэргээх.
function MemberActions({ courseId, member }: { courseId: string; member: AdminCourseMemberRow }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const label = member.name || member.email;

  const restore = () =>
    startTransition(async () => {
      setError((await restoreCourseMemberAction(courseId, member.userId)).error);
    });

  return (
    <div className="flex flex-col items-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${label} — үйлдэл`} disabled={pending} />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48 text-[12px]">
          {member.status === "REMOVED" ? (
            <DropdownMenuItem onClick={restore}>
              <RotateCcw aria-hidden /> Сэргээх
            </DropdownMenuItem>
          ) : (
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" disabled={member.status !== "JOINED"} onClick={() => setConfirmOpen(true)}>
                <UserX aria-hidden /> Telegram-аас хасах
              </DropdownMenuItem>
              {member.status !== "JOINED" ? (
                <DropdownMenuLabel className="max-w-56 pt-0 text-[11px] leading-snug font-normal text-[#9c8c84]">Telegram-д ороогүй байна.</DropdownMenuLabel>
              ) : null}
            </DropdownMenuGroup>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? <p className="mt-1 max-w-56 text-right text-[11px] text-destructive">{error}</p> : null}

      <ConfirmDialog
        title={`${label}-г Telegram channel-ээс хасах уу?`}
        confirmLabel="Хасах"
        action={async () => setError((await removeCourseMemberAction(courseId, member.userId)).error)}
        fields={{}}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      />
    </div>
  );
}
