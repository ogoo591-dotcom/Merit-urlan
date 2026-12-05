import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";

import { ComingSoonPage } from "@/components/layout/coming-soon-page";
import { PatternCard } from "@/features/patterns/components/pattern-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import type { CatalogSearchParams } from "@/features/catalog/catalog-params";
import { ListingView, parseListingParams } from "@/features/catalog/components/listing-view";
import { PATTERNS_OPEN } from "@/lib/site-config";
import { getPatternCatalog } from "@/server/services/patterns/queries";
import { getPurchasedPatternIds } from "@/server/services/purchases/queries";

export const metadata: Metadata = { title: "Схем заавар | Merit Studio" };

const sortOptions = [
  { value: "default", label: "Санал болгох" },
  { value: "new", label: "Шинэ" },
  { value: "price_asc", label: "Үнэ: багаас их" },
  { value: "price_desc", label: "Үнэ: ихээс бага" },
  { value: "name", label: "Нэрээр (А–Я)" },
];

export default async function PatternsPage({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  if (!PATTERNS_OPEN) return <ComingSoonPage title="Схем заавар" />;
  const state = parseListingParams(await searchParams, "access", sortOptions);
  const { userId } = await auth();
  const [catalog, purchased] = await Promise.all([
    getPatternCatalog({ category: state.category, levels: state.level, query: state.q, sort: state.sort, minPrice: state.min, maxPrice: state.max }),
    getPurchasedPatternIds(userId),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100svh-var(--header-h,130px))] bg-[#fcf6f0]">
        <ListingView
          base="/patterns"
          title="Схем заавар"
          description="Орчуулсан схемүүд. Үнэгүй схем дээр дарахад шууд нээгдэнэ, төлбөртэйг нь төлбөр төлсний дараа үзнэ. Авсан схем тань “Миний захиалгууд”-д хадгалагдана."
          unit="схем"
          categoryParam="access"
          state={state}
          catalog={catalog}
          sortOptions={sortOptions}
        >
          {catalog.items.map((pattern) => (
            <li key={pattern.id}>
              <PatternCard pattern={pattern} purchased={purchased.includes(pattern.id)} />
            </li>
          ))}
        </ListingView>
      </main>
      <SiteFooter />
    </>
  );
}
