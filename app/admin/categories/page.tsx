import { Plus } from "lucide-react";
import Link from "next/link";

import { BrandDialog } from "@/features/admin/components/brand-dialog";
import { BrandList } from "@/features/admin/components/brand-list";
import { CategoryDialog } from "@/features/admin/components/category-dialog";
import { CategoryTree } from "@/features/admin/components/category-tree";
import { ColorDialog } from "@/features/admin/components/color-dialog";
import { ColorList } from "@/features/admin/components/color-list";
import { OriginDialog } from "@/features/admin/components/origin-dialog";
import { OriginList } from "@/features/admin/components/origin-list";
import { PageHeader } from "@/features/admin/components/ui";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { getAdminBrands, getAdminCategories, getAdminColors, getAdminOrigins } from "@/server/services/catalog/queries";
import { productTypeLabels, type ProductType } from "@/types/catalog";

const types: ProductType[] = ["HANDMADE", "MATERIAL"];

// Гар урлал / Материалын ангилал (md_category) — дэлгүүрийн drawer, шүүлтүүр, барааны формын ганц эх сурвалж.
export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin();
  const type: ProductType = (await searchParams).type === "MATERIAL" ? "MATERIAL" : "HANDMADE";
  const [trees, origins, brands, colors] = await Promise.all([getAdminCategories(), getAdminOrigins(), getAdminBrands(), getAdminColors()]);
  const nodes = trees[type];

  return (
    <div>
      <PageHeader
        title="Ангилал"
        description="Дэлгүүрийн цэс, шүүлтүүрт харагдах ангилал, дэд ангилал"
        action={
          <div className="flex flex-wrap gap-2">
            {type === "MATERIAL" ? (
              <>
                <OriginDialog
                  trigger={{
                    variant: "outline",
                    children: (
                      <>
                        <Plus aria-hidden /> Шинэ гарал үүсэл
                      </>
                    ),
                  }}
                />
                <ColorDialog
                  trigger={{
                    variant: "outline",
                    children: (
                      <>
                        <Plus aria-hidden /> Шинэ өнгө
                      </>
                    ),
                  }}
                />
              </>
            ) : null}
            <BrandDialog
              trigger={{
                variant: "outline",
                children: (
                  <>
                    <Plus aria-hidden /> Шинэ брэнд
                  </>
                ),
              }}
            />
            <CategoryDialog
              key={type}
              type={type}
              parents={nodes.map(({ id, name }) => ({ id, name }))}
              origins={origins}
              trigger={{
                children: (
                  <>
                    <Plus aria-hidden /> Шинэ ангилал
                  </>
                ),
              }}
            />
          </div>
        }
      />

      <nav aria-label="Ангиллын төрөл" className="mt-6 flex gap-2">
        {types.map((value) => (
          <Link
            key={value}
            href={value === "HANDMADE" ? "/admin/categories" : "/admin/categories?type=MATERIAL"}
            aria-current={value === type ? "page" : undefined}
            className={cn(
              "h-8 rounded-full px-4 text-[12px] leading-8 font-medium transition",
              value === type ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground ring-1 ring-border hover:ring-primary",
            )}
          >
            {productTypeLabels[value]}
            <span className={value === type ? "opacity-80" : "text-muted-foreground"}> ({trees[value].length})</span>
          </Link>
        ))}
      </nav>

      {type === "MATERIAL" ? <OriginList origins={origins} /> : null}
      <BrandList brands={brands} />
      {type === "MATERIAL" ? <ColorList colors={colors} /> : null}
      <CategoryTree type={type} nodes={nodes} origins={origins} />
    </div>
  );
}
