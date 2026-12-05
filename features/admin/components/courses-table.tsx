"use client";

import { Eye, EyeOff, MoreHorizontal, Pencil, Trash2, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CourseDialog } from "@/features/admin/components/course-dialog";
import { StatusPill } from "@/features/admin/components/ui";
import { formatPrice } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { cn } from "@/lib/utils";
import { deleteCourseAction, getCourseFormAction, setCourseActiveAction } from "@/server/services/courses/admin-actions";
import type { AdminCourseRow, Course } from "@/types/courses";

const helper = createDataTableColumns<AdminCourseRow>();
const courseId = (course: AdminCourseRow) => course.id;

const columns = helper.columns([
  helper.accessor("title", {
    header: "Сургалт",
    enableSorting: true,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Image src={row.original.cover} alt="" width={40} height={40} className="size-10 rounded-lg bg-[#faf7f6] object-cover" />
        <span className={cn("font-medium", !row.original.isActive && "text-muted-foreground")}>{row.original.title}</span>
        {!row.original.isActive ? <StatusPill className="bg-[#efe9e4] text-[#7a6b63]">Нуусан</StatusPill> : null}
      </div>
    ),
  }),
  helper.accessor("price", { header: "Үнэ", enableSorting: true, cell: ({ getValue }) => formatPrice(getValue()) }),
  helper.display({
    id: "lessons",
    header: "Хичээл",
    cell: ({ row }) => {
      const { freeLessons, telegramLessons, hasTelegram } = row.original;
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="whitespace-nowrap text-muted-foreground">
            {freeLessons} үнэгүй · {telegramLessons} Telegram
          </span>
          {telegramLessons && !hasTelegram ? <StatusPill className="bg-[#fdf1d6] text-[#8a5a00]">Telegram линкгүй</StatusPill> : null}
        </div>
      );
    },
  }),
  helper.accessor("sold", { header: "Борлуулалт", cell: ({ getValue }) => getValue() }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Үйлдэл</span>,
    meta: { className: "w-0" },
    cell: ({ row }) => <CourseActions course={row.original} />,
  }),
]);

export function CoursesTable({ rows, total, query }: { rows: AdminCourseRow[]; total: number; query: TableQuery }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={courseId}
      emptyText="Сургалт алга"
      searchPlaceholder="Нэрээр хайх"
      tableClassName="min-w-[720px]"
    />
  );
}

// Мөрийн «⋯» цэс: засах, сайтаас нуух/харуулах, устгах (худалдан авалттай бол хаалттай — нууна).
// Засахад видео линктэй бүтэн сургалтыг серверээс уншаад dialog нээнэ. Цонхнууд цэснээс гадна (цэс хаагдахад unmount болохгүй).
function CourseActions({ course }: { course: AdminCourseRow }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [pending, startTransition] = useTransition();
  const openEdit = () =>
    startTransition(async () => {
      setEditing(await getCourseFormAction(course.id));
    });
  const blocked = course.sold ? "Худалдан авалттай тул устгахгүй, нууна." : null;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${course.title} — үйлдэл`} disabled={pending} />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48 text-[12px]">
          <DropdownMenuItem onClick={openEdit}>
            <Pencil aria-hidden /> Засах
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => setCourseActiveAction(course.id, !course.isActive))}>
            {course.isActive ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {course.isActive ? "Сайтаас нуух" : "Сайтад харуулах"}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={`/admin/courses/${course.id}/members`} />}>
            <Users aria-hidden /> Гишүүд
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant="destructive" disabled={!!blocked} onClick={() => setConfirmOpen(true)}>
              <Trash2 aria-hidden /> Устгах
            </DropdownMenuItem>
            {blocked ? <DropdownMenuLabel className="max-w-56 pt-0 text-[11px] leading-snug font-normal text-[#9c8c84]">{blocked}</DropdownMenuLabel> : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {editing ? <CourseDialog course={editing} open onOpenChange={(open) => !open && setEditing(null)} /> : null}
      <ConfirmDialog
        title={`"${course.title}"-г устгах уу?`}
        action={deleteCourseAction}
        fields={{ id: course.id }}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      />
    </div>
  );
}
