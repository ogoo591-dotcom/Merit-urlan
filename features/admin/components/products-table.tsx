"use client";

import { Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import { useMemo } from "react";

import { createDataTableColumns } from "@/components/common/data-table/columns";
import { DataTable } from "@/components/common/data-table/data-table";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { ProductDialog } from "@/features/admin/components/product-dialog";
import { StatusPill } from "@/features/admin/components/ui";
import { formatPrice } from "@/lib/format";
import type { TableQuery } from "@/lib/table-query";
import { cn } from "@/lib/utils";
import { deleteProductAction, updateStockAction } from "@/server/services/catalog/admin-actions";
import { productTypeLabels, type ProductType, type StoreProduct } from "@/types/catalog";

type FormOptions = { categories: string[]; subcategories: string[]; brands: string[] };

const helper = createDataTableColumns<StoreProduct>();
const productId = (product: StoreProduct) => product.id;

export function ProductsTable({
  rows,
  total,
  query,
  type,
  options,
}: {
  rows: StoreProduct[];
  total: number;
  query: TableQuery;
  type: ProductType;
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
              <span className="font-medium">{row.original.name}</span>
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
            row.original.availability === "made_to_order" ? (
              <StatusPill className="bg-[#fdf1d6] text-[#8a5a00]">Захиалгаар · {row.original.leadDays} хоног</StatusPill>
            ) : (
              <StatusPill className="bg-[#e3f4e8] text-[#1f7a3d]">Бэлэн</StatusPill>
            ),
        }),
        helper.accessor("stock", {
          header: "Үлдэгдэл",
          enableSorting: true,
          cell: ({ row }) => <StockForm product={row.original} />,
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Үйлдэл</span>,
          meta: { className: "w-0" },
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <ProductDialog
                product={row.original}
                defaultType={row.original.type}
                {...options}
                trigger={{
                  variant: "ghost",
                  size: "sm",
                  className: "text-primary",
                  children: (
                    <>
                      <Pencil aria-hidden /> Засах
                    </>
                  ),
                }}
              />
              <ConfirmDialog
                title={`"${row.original.name}"-г устгах уу?`}
                description="Сайтаас алга болно. Хуучин захиалгын мэдээлэл хэвээр үлдэнэ."
                action={deleteProductAction}
                fields={{ id: row.original.id }}
                trigger={{
                  variant: "ghost",
                  size: "icon-sm",
                  className: "text-destructive",
                  "aria-label": `${row.original.name} устгах`,
                  children: <Trash2 aria-hidden />,
                }}
              />
            </div>
          ),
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
      tabs={{
        param: "type",
        label: "Төрлөөр шүүх",
        value: type,
        options: (["HANDMADE", "MATERIAL"] as const).map((value) => ({ value, label: productTypeLabels[value] })),
      }}
      tableClassName="min-w-[760px]"
    />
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
