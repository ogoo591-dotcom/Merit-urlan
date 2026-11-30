"use client";

import { Eye, EyeOff, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import { useMemo, useState, useTransition } from "react";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProductDialog } from "@/features/admin/components/product-dialog";
import { StatusPill } from "@/features/admin/components/ui";
import { formatPrice } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { cn } from "@/lib/utils";
import { deleteProductAction, setProductActiveAction, updateStockAction } from "@/server/services/catalog/admin-actions";
import type { BrandOption, CategoryTrees, ColorOption, OriginOption, StoreProduct } from "@/types/catalog";

type FormOptions = { categories: CategoryTrees; brands: BrandOption[]; origins: OriginOption[]; colors: ColorOption[] };

const helper = createDataTableColumns<StoreProduct>();
const productId = (product: StoreProduct) => product.id;

export function ProductsTable({
  rows,
  total,
  query,
  options,
}: {
  rows: StoreProduct[];
  total: number;
  query: TableQuery;
  options: FormOptions;
}) {
  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: "Бараа",
          enableSorting: true,
          cell: ({ row }) => (
            <div className="flex items-center gap-3">
              <Image src={row.original.images[0] ?? "/Logo.png"} alt="" width={40} height={40} className="size-10 rounded-lg bg-[#faf7f6] object-contain" />
              <span className={cn("font-medium", row.original.isActive === false && "text-muted-foreground")}>{row.original.name}</span>
              {row.original.isActive === false ? <StatusPill className="bg-[#efe9e4] text-[#7a6b63]">Нуусан</StatusPill> : null}
            </div>
          ),
        }),
        helper.display({
          id: "category",
          header: "Ангилал",
          cell: ({ row }) => (
            <span className="text-muted-foreground">
              {row.original.category}
              {row.original.subcategory ? ` / ${row.original.subcategory}` : ""}
              {row.original.origin ? ` · ${row.original.origin}` : ""}
            </span>
          ),
        }),
        helper.accessor("price", { header: "Үнэ", enableSorting: true, cell: ({ getValue }) => formatPrice(getValue()) }),
        helper.display({
          id: "availability",
          header: "Бэлэн байдал",
          cell: ({ row }) =>
            row.original.availability === "MADE_TO_ORDER" ? (
              <StatusPill className="bg-[#fdf1d6] text-[#8a5a00]">Захиалгаар · {row.original.leadDays} хоног</StatusPill>
            ) : (
              <StatusPill className="bg-[#e3f4e8] text-[#1f7a3d]">Бэлэн</StatusPill>
            ),
        }),
        helper.accessor("stock", {
          header: "Үлдэгдэл",
          enableSorting: true,
          // Өнгөтэй бараа: нийлбэр + өнгөний тоо, үлдэгдлийг засах цонхноос өнгө бүрээр.
          cell: ({ row }) =>
            row.original.variants?.length ? (
              <span className="text-[12px]">
                {row.original.stock} <span className="text-muted-foreground">· {row.original.variants.length} өнгө</span>
              </span>
            ) : (
              <StockForm product={row.original} />
            ),
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Үйлдэл</span>,
          meta: { className: "w-0" },
          cell: ({ row }) => <ProductActions product={row.original} options={options} />,
        }),
      ]),
    [options],
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      total={total}
      query={query}
      getRowId={productId}
      emptyText="Бараа алга"
      searchPlaceholder="Нэр, ангиллаар хайх"
      tableClassName="min-w-[760px]"
    />
  );
}

// Мөрийн «⋯» цэс: засах, дэлгүүрээс нуух/харуулах, устгах. Цонхнууд цэснээс гадна (цэс хаагдахад unmount болохгүй).
function ProductActions({ product, options }: { product: StoreProduct; options: FormOptions }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const active = product.isActive !== false;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${product.name} — үйлдэл`} disabled={pending} />}>
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48 text-[12px]">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil aria-hidden /> Засах
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => setProductActiveAction(product.id, !active))}>
            {active ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {active ? "Дэлгүүрээс нуух" : "Дэлгүүрт харуулах"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
            <Trash2 aria-hidden /> Устгах
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ProductDialog
        product={product}
        defaultType={product.type}
        {...options}
        open={dialog === "edit"}
        onOpenChange={(open) => setDialog(open ? "edit" : null)}
      />
      <ConfirmDialog
        title={`"${product.name}"-г устгах уу?`}
        action={deleteProductAction}
        fields={{ id: product.id }}
        open={dialog === "delete"}
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
      />
    </div>
  );
}

// key нь үлдэгдлээр — хадгалсны дараа серверийн шинэ утга defaultValue-д орно.
function StockForm({ product }: { product: StoreProduct }) {
  return (
    <form key={product.stock} action={updateStockAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={product.id} />
      <label className="sr-only" htmlFor={`stock-${product.id}`}>
        Үлдэгдэл
      </label>
      <input
        id={`stock-${product.id}`}
        name="stock"
        type="number"
        min={0}
        defaultValue={product.stock}
        className={cn(
          "w-20 rounded-lg border px-2.5 py-1.5 text-[12px] outline-none focus:border-primary",
          product.stock === 0 ? "border-[#e8b4b4] bg-[#fdf3f3]" : product.stock <= 2 ? "border-[#f0d9a8] bg-[#fdf9ef]" : "border-border",
        )}
      />
      <FormSubmitButton variant="outline" size="sm">
        Хадгалах
      </FormSubmitButton>
    </form>
  );
}
