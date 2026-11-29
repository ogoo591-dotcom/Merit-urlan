"use server";

import { getStoreCategories, searchProducts } from "@/server/services/catalog/queries";

export async function searchCatalog(query: string) {
  return searchProducts(String(query));
}

// «☰ Бүгд» drawer-ийн ангиллын картууд (нийтийн, зөвхөн идэвхтэй ангилал).
export async function getDrawerCategories() {
  return getStoreCategories();
}
