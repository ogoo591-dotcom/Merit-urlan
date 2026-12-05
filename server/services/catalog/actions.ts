"use server";

import { getStoreCategories } from "@/server/services/catalog/queries";

// «☰ Бүгд» drawer-ийн ангиллын картууд (нийтийн, зөвхөн идэвхтэй ангилал).
export async function getDrawerCategories() {
  return getStoreCategories();
}
