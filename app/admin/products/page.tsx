import { Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { buttonVariants } from "@/components/ui/button";
import { ProductDialog } from "@/features/admin/components/product-dialog";
import { PageHeader, StatusPill } from "@/features/admin/components/ui";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { deleteProductAction, updateStockAction } from "@/server/services/catalog/admin-actions";
import { getProducts } from "@/server/services/catalog/queries";
import { productTypeLabels, type ProductType } from "@/types/catalog";

const unique = (values: Array<string | undefined>) => [...new Set(values.filter((value): value is string => Boolean(value)))];

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ type?: string; q?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const type: ProductType = params.type === "MATERIAL" ? "MATERIAL" : "HANDMADE";
  const [products, all] = await Promise.all([getProducts({ type, query: params.q?.trim() || undefined }), getProducts({})]);
  // Формын санал болгох жагсаалт (ангилал, дэд ангилал, брэнд).
  const options = {
    categories: unique(all.map((item) => item.category)),
    subcategories: unique(all.map((item) => item.subcategory)),
    brands: unique(all.map((item) => item.brand)),
  };

  return (
    <div>
      <PageHeader
        title="Бүтээгдэхүүн"
        description="Гар урлал, материал нэмэх, засах, үлдэгдэл өөрчлөх"
        action={
          <ProductDialog
            defaultType={type}
            {...options}
            trigger={{
              children: (
                <>
                  <Plus aria-hidden /> Шинэ бүтээгдэхүүн
                </>
              ),
            }}
          />
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["HANDMADE", "MATERIAL"] as const).map((value) => (
            <Link
              key={value}
              href={`/admin/products?type=${value}`}
              className={cn(buttonVariants({ variant: type === value ? "default" : "outline", size: "sm" }), "rounded-full px-4")}
            >
              {productTypeLabels[value]}
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="type" value={type} />
          <input name="q" defaultValue={params.q} placeholder="Нэрээр хайх" className="rounded-xl border border-border bg-card px-3.5 py-2 text-[12px] outline-none focus:border-primary" />
        </form>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[20px] border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className="border-b border-muted text-[11px] text-[#9c8c84]">
            <tr>
              <th className="px-5 py-3 font-medium">Бараа</th>
              <th className="px-5 py-3 font-medium">Ангилал</th>
              <th className="px-5 py-3 font-medium">Үнэ</th>
              <th className="px-5 py-3 font-medium">Бэлэн байдал</th>
              <th className="px-5 py-3 font-medium">Үлдэгдэл</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-muted">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Image src={product.images[0] ?? "/Logo.png"} alt="" width={40} height={40} className="h-10 w-10 rounded-lg bg-[#faf7f6] object-contain" />
                    <span className="font-medium">{product.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-muted-foreground">
                  {product.category}
                  {product.subcategory ? ` / ${product.subcategory}` : ""}
                  {product.origin ? ` · ${product.origin}` : ""}
                </td>
                <td className="px-5 py-3">{formatPrice(product.price)}</td>
                <td className="px-5 py-3">
                  {product.availability === "made_to_order" ? (
                    <StatusPill className="bg-[#fdf1d6] text-[#8a5a00]">Захиалгаар · {product.leadDays} хоног</StatusPill>
                  ) : (
                    <StatusPill className="bg-[#e3f4e8] text-[#1f7a3d]">Бэлэн</StatusPill>
                  )}
                </td>
                <td className="px-5 py-3">
                  <form action={updateStockAction} className="flex items-center gap-2">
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
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <ProductDialog
                      product={product}
                      defaultType={product.type}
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
                      title={`"${product.name}"-г устгах уу?`}
                      description="Сайтаас алга болно. Хуучин захиалгын мэдээлэл хэвээр үлдэнэ."
                      action={deleteProductAction}
                      fields={{ id: product.id }}
                      trigger={{
                        variant: "ghost",
                        size: "icon-sm",
                        className: "text-destructive",
                        "aria-label": `${product.name} устгах`,
                        children: <Trash2 aria-hidden />,
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {!products.length ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#9c8c84]">
                  Бараа алга
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
