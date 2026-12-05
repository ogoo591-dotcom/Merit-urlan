import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetailView } from "@/features/catalog/components/product-detail";
import { getProduct } from "@/server/services/catalog/queries";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return product ? { title: `${product.name} | Merit Studio`, description: product.description } : {};
}

export default async function Page({ params }: Props) {
  const product = await getProduct((await params).id);
  if (!product || product.type !== "HANDMADE") notFound();
  return (
    <>
      <main className="min-h-[calc(100svh-var(--header-h,130px))] bg-[#fcf6f0]">
        <ProductDetailView product={product} />
      </main>
    </>
  );
}
