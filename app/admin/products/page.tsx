import { Plus } from "lucide-react";

import { ProductDialog } from "@/features/admin/components/product-dialog";
import { ProductsTable } from "@/features/admin/components/products-table";
import { PageHeader } from "@/features/admin/components/ui";
import { parseTableQuery } from "@/lib/table-query";
import { requireAdmin } from "@/server/auth";
import { getAdminProducts, getProductFormOptions } from "@/server/services/catalog/queries";
import { adminProductSorts, productTypeLabels, type ProductType } from "@/types/catalog";

// Гар урлал, материал нь sidebar-т тусдаа цэс, нэг хуудсыг ?type-аар ялгана.
const pageText: Record<ProductType, { description: string; create: string }> = {
  HANDMADE: { description: "Гар урлалын бараа нэмэх, засах, үлдэгдэл өөрчлөх", create: "Шинэ гар урлал" },
  MATERIAL: { description: "Утас, туслах материал нэмэх, засах, үлдэгдэл өөрчлөх", create: "Шинэ материал" },
};

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const type: ProductType = params.type === "MATERIAL" ? "MATERIAL" : "HANDMADE";
  const query = parseTableQuery(params, { sortable: adminProductSorts, defaultSort: { id: "createdAt", desc: true } });
  const [{ rows, total }, options] = await Promise.all([getAdminProducts(type, query), getProductFormOptions()]);

  return (
    <div>
      <PageHeader
        title={productTypeLabels[type]}
        description={pageText[type].description}
        action={
          <ProductDialog
            defaultType={type}
            {...options}
            trigger={{
              children: (
                <>
                  <Plus aria-hidden /> {pageText[type].create}
                </>
              ),
            }}
          />
        }
      />
      <ProductsTable rows={rows} total={total} query={query} options={options} />
    </div>
  );
}
