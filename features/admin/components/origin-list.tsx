"use client";

import { Eye, EyeOff, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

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
import { OriginDialog } from "@/features/admin/components/origin-dialog";
import { cn } from "@/lib/utils";
import { deleteOriginAction, setOriginActiveAction } from "@/server/services/catalog/admin-actions";
import type { AdminOrigin } from "@/types/catalog";

// Материал табын гарал үүслийн чипүүд: нэр · барааны тоо, «⋯» цэс (засах, нуух/харуулах, устгах).
export function OriginList({ origins }: { origins: AdminOrigin[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-medium text-[#9c8c84]">Гарал үүсэл:</span>
      {origins.length ? origins.map((origin) => <OriginChip key={origin.id} origin={origin} />) : <span className="text-[11px] text-[#9c8c84]">алга</span>}
    </div>
  );
}

function OriginChip({ origin }: { origin: AdminOrigin }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = origin.categoryCount
    ? `${origin.categoryCount} ангилалд ашиглагдаж байгаа тул устгах боломжгүй.`
    : origin.productCount
      ? `${origin.productCount} бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.`
      : origin.linkedCount
        ? "Устгасан бараанд холбоотой тул устгах боломжгүй. Нууж болно."
        : null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[#eadfd5] bg-white py-0.5 pr-0.5 pl-3 text-[12px]",
        !origin.isActive && "bg-[#fbf8f6] text-[#9c8c84]",
      )}
    >
      {origin.name}
      <span className="text-[11px] text-[#9c8c84]">· {origin.productCount}</span>
      {!origin.isActive ? <span className="text-[10px] text-[#9c8c84]">(нуусан)</span> : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${origin.name} — үйлдэл`} disabled={pending} className="size-6 rounded-full" />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-52 text-[12px]">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil aria-hidden /> Засах
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => setOriginActiveAction(origin.id, !origin.isActive))}>
            {origin.isActive ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {origin.isActive ? "Дэлгүүрээс нуух" : "Дэлгүүрт харуулах"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant="destructive" disabled={!!blocked} onClick={() => setDialog("delete")}>
              <Trash2 aria-hidden /> Устгах
            </DropdownMenuItem>
            {blocked ? <DropdownMenuLabel className="max-w-56 pt-0 text-[11px] leading-snug font-normal text-[#9c8c84]">{blocked}</DropdownMenuLabel> : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <OriginDialog origin={origin} open={dialog === "edit"} onOpenChange={(open) => setDialog(open ? "edit" : null)} />
      {!blocked ? (
        <ConfirmDialog
          title="Гарал үүсэл устгах уу?"
          description={`«${origin.name}» устгана. Буцаах боломжгүй.`}
          action={deleteOriginAction}
          fields={{ id: origin.id }}
          open={dialog === "delete"}
          onOpenChange={(open) => setDialog(open ? "delete" : null)}
        />
      ) : null}
    </span>
  );
}
