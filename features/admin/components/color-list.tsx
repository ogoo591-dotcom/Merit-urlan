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
import { ColorDialog } from "@/features/admin/components/color-dialog";
import { cn } from "@/lib/utils";
import { deleteColorAction, setColorActiveAction } from "@/server/services/catalog/admin-actions";
import type { AdminColor } from "@/types/catalog";

// Материал табын өнгөний чипүүд: нэр · барааны тоо, «⋯» цэс (засах, нуух/харуулах, устгах).
export function ColorList({ colors }: { colors: AdminColor[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-medium text-[#9c8c84]">Өнгө:</span>
      {colors.length ? colors.map((color) => <ColorChip key={color.id} color={color} />) : <span className="text-[11px] text-[#9c8c84]">алга</span>}
    </div>
  );
}

function ColorChip({ color }: { color: AdminColor }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = color.productCount
    ? `${color.productCount} бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.`
    : color.linkedCount
      ? "Устгасан бараанд холбоотой тул устгах боломжгүй. Нууж болно."
      : null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[#eadfd5] bg-white py-0.5 pr-0.5 pl-3 text-[12px]",
        !color.isActive && "bg-[#fbf8f6] text-[#9c8c84]",
      )}
    >
      <span aria-hidden className="size-3.5 rounded-full ring-1 ring-[#2f2420]/15" style={{ background: color.hex }} />
      {color.name}
      <span className="text-[11px] text-[#9c8c84]">· {color.productCount}</span>
      {!color.isActive ? <span className="text-[10px] text-[#9c8c84]">(нуусан)</span> : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${color.name} — үйлдэл`} disabled={pending} className="size-6 rounded-full" />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-52 text-[12px]">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil aria-hidden /> Засах
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => setColorActiveAction(color.id, !color.isActive))}>
            {color.isActive ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {color.isActive ? "Шүүлтүүрээс нуух" : "Шүүлтүүрт харуулах"}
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

      <ColorDialog color={color} open={dialog === "edit"} onOpenChange={(open) => setDialog(open ? "edit" : null)} />
      {!blocked ? (
        <ConfirmDialog
          title="Өнгө устгах уу?"
          description={`«${color.name}» устгана. Буцаах боломжгүй.`}
          action={deleteColorAction}
          fields={{ id: color.id }}
          open={dialog === "delete"}
          onOpenChange={(open) => setDialog(open ? "delete" : null)}
        />
      ) : null}
    </span>
  );
}
