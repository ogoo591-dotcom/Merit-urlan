import "server-only";

import * as brandRepo from "@/server/repository/catalog/brand";
import * as categoryRepo from "@/server/repository/catalog/category";
import * as productRepo from "@/server/repository/catalog/product";
import * as productColorRepo from "@/server/repository/catalog/product-color";
import * as productImageRepo from "@/server/repository/catalog/product-image";
import * as orderItemRepo from "@/server/repository/order/order-item";
import { transaction } from "@/server/repository/transaction";
import { slugify } from "@/server/shared/form";
import { publicImageUrl, removeImages } from "@/server/storage/images";
import type { StoreProduct } from "@/types/catalog";

// Бараа, материал засах (админ).

// Монгол нэрээр ирсэн ангилал/дэд ангиллыг md_category-ийн id болгоно.
async function resolveCategoryId(product: StoreProduct) {
  const categories = await categoryRepo.listCategories();
  const top = categories.find(
    (item) =>
      item.typeCode === product.type &&
      !item.parentId &&
      item.name === product.category,
  );
  const target = product.subcategory
    ? categories.find(
        (item) =>
          item.parentId === top?.id && item.name === product.subcategory,
      )
    : top;
  if (!target)
    throw new Error(
      `"${product.category}${product.subcategory ? ` / ${product.subcategory}` : ""}" ангилал олдсонгүй.`,
    );
  return target.id;
}

// Шинэ барааны id (URL slug): оруулсан id эсвэл нэрнээс. Давхардвал алдаа.
export async function resolveNewProductId(rawId: string, name: string) {
  const id = slugify(rawId || name, "item");
  if (await productRepo.productIdExists(id)) throw new Error("Энэ ID-тай бараа аль хэдийн байна. Өөр ID оруулна уу.");
  return id;
}

// product.images нь bucket доторх зам (эсвэл public/ доторх хуучин зам). Хассан зургийг transaction-ий дараа bucket-аас устгана.
export async function saveProduct(product: StoreProduct, originalId?: string) {
  if (product.origin && product.type !== "MATERIAL") throw new Error("Гарал үүсэл зөвхөн материалд байна.");
  const categoryId = await resolveCategoryId(product);
  const before = originalId ? (await productImageRepo.listImagesByProductIds([originalId])).map((image) => image.path) : [];
  await transaction(async (tx) => {
    const brandId = product.brand
      ? (await brandRepo.upsertBrandByName(product.brand, tx)).id
      : null;
    const values = {
      categoryId,
      brandId,
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      availability: product.availability,
      leadDays: product.leadDays ?? null,
      origin: product.origin ?? null,
    };
    const id = originalId ?? product.id;
    if (originalId) {
      await productRepo.updateProduct(id, values, tx);
    } else {
      if (await productRepo.productIdExists(id, tx))
        throw new Error("Энэ ID-тай бараа аль хэдийн байна.");
      await productRepo.insertProducts([{ id, ...values }], tx);
    }
    await productImageRepo.deleteImagesByProduct(id, tx);
    await productImageRepo.insertProductImages(
      product.images.map((path, position) => ({
        productId: id,
        path,
        position,
      })),
      tx,
    );
    await productColorRepo.deleteColorsByProduct(id, tx);
    await productColorRepo.insertProductColors(
      [...new Set(product.colors ?? [])].map((colorKey) => ({
        productId: id,
        colorKey,
      })),
      tx,
    );
  });
  await removeUnusedImages(before.filter((path) => !product.images.includes(path)));
}

// Захиалгын түүхэнд (md_order_item.image) ашиглагдаагүй зургийг л устгана.
async function removeUnusedImages(paths: string[]) {
  if (!paths.length) return;
  const used = new Set(await orderItemRepo.listUsedImages(paths.map(publicImageUrl)));
  await removeImages(paths.filter((path) => !used.has(publicImageUrl(path))));
}

// Захиалга, материалын холбоос эвдрэхгүйн тулд мөрийг устгахгүй, deleted_at тэмдэглэнэ.
export async function deleteProduct(id: string) {
  await productRepo.softDeleteProduct(id);
}

export async function setProductStock(id: string, stock: number) {
  await productRepo.updateProduct(id, {
    stock: Math.max(0, Math.floor(stock)),
  });
}
