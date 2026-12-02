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
import { BrandDialog } from "@/features/admin/components/brand-dialog";
import { cn } from "@/lib/utils";
import { deleteBrandAction, setBrandActiveAction } from "@/server/services/catalog/admin-actions";
import type { AdminBrand } from "@/types/catalog";

// Ангиллын хуудасны (хоёр таб) брэндийн чипүүд: нэр · барааны тоо, «⋯» цэс (засах, нуух/харуулах, устгах).
export function BrandList({ brands }: { brands: AdminBrand[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-medium text-[#9c8c84]">Брэнд:</span>
      {brands.length ? brands.map((brand) => <BrandChip key={brand.id} brand={brand} />) : <span className="text-[11px] text-[#9c8c84]">алга</span>}
    </div>
  );
}

function BrandChip({ brand }: { brand: AdminBrand }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = brand.productCount
    ? `${brand.productCount} бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.`
    : brand.linkedCount
      ? "Устгасан бараанд холбоотой тул устгах боломжгүй. Нууж болно."
      : null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[#eadfd5] bg-white py-0.5 pr-0.5 pl-3 text-[12px]",
        !brand.isActive && "bg-[#fbf8f6] text-[#9c8c84]",
      )}
    >
      {brand.name}
      <span className="text-[11px] text-[#9c8c84]">· {brand.productCount}</span>
      {!brand.isActive ? <span className="text-[10px] text-[#9c8c84]">(нуусан)</span> : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${brand.name} — үйлдэл`} disabled={pending} className="size-6 rounded-full" />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-52 text-[12px]">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil aria-hidden /> Засах
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => setBrandActiveAction(brand.id, !brand.isActive))}>
            {brand.isActive ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {brand.isActive ? "Дэлгүүрээс нуух" : "Дэлгүүрт харуулах"}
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

      <BrandDialog brand={brand} open={dialog === "edit"} onOpenChange={(open) => setDialog(open ? "edit" : null)} />
      {!blocked ? (
        <ConfirmDialog
          title="Брэнд устгах уу?"
          description={`«${brand.name}» устгана. Буцаах боломжгүй.`}
          action={deleteBrandAction}
          fields={{ id: brand.id }}
          open={dialog === "delete"}
          onOpenChange={(open) => setDialog(open ? "delete" : null)}
        />
      ) : null}
    </span>
  );
}
