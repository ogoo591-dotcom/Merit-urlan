import "server-only";

import { randomUUID } from "node:crypto";

import * as brandRepo from "@/server/repository/catalog/brand";
import * as categoryRepo from "@/server/repository/catalog/category";
import * as categoryTypeRepo from "@/server/repository/catalog/category-type";
import * as colorRepo from "@/server/repository/catalog/color";
import * as originRepo from "@/server/repository/catalog/origin";
import * as productRepo from "@/server/repository/catalog/product";
import * as variantRepo from "@/server/repository/catalog/product-variant";
import * as fileRepo from "@/server/repository/file/file";
import * as fileTypeRepo from "@/server/repository/file/file-type";
import * as orderItemRepo from "@/server/repository/order/order-item";
import { transaction } from "@/server/repository/transaction";
import { publicImageUrl, removeImages } from "@/server/storage/images";
import type { ProductType, StoreProduct } from "@/types/catalog";

// Бараа, материал засах (админ).

// Шинэ барааны id (uuid). Зургийн хавтас (products/<id>/) нэрлэхэд хадгалахаас өмнө хэрэгтэй тул сервер урьдчилан үүсгэнэ.
export function newProductId() {
  return randomUUID();
}

export type VariantInput = { colorId: string; number?: string; stock: number };

// product.images нь bucket доторх зам (эсвэл public/ доторх хуучин зам). Хассан зургийг transaction-ий дараа bucket-аас устгана.
// categoryId нь хамгийн нарийн түвшний ангилал. Гарал үүсэл: ангиллынх → эцэг ангиллынх → формд гараар өгсөн.
// variants: зөвхөн материалд. Байвал stock = нийлбэр; өнгөөр нь тааруулж шинэчилнэ (захиалгын variant_id хадгалагдана).
export async function saveProduct(product: StoreProduct, categoryId: string, originalId?: string, variants: VariantInput[] = []) {
  const category = await categoryRepo.findCategory(categoryId);
  if (!category) throw new Error("Ангилал олдсонгүй.");
  if (category.typeCode !== product.type) throw new Error("Ангилал барааны төрөлтэй таарахгүй байна.");
  // Дэд ангилалтай ангилалд шууд оноовол дэлгүүрийн дэд ангиллын шүүлтүүрт гарахгүй.
  if ((await categoryRepo.listCategories()).some((item) => item.parentId === category.id)) throw new Error("Дэд ангиллаа сонгоно уу.");
  const parent = category.parentId ? await categoryRepo.findCategory(category.parentId) : null;
  const originId = category.originId ?? parent?.originId ?? product.originId ?? null;
  if (originId && product.type !== "MATERIAL") throw new Error("Гарал үүсэл зөвхөн материалд байна.");
  if (variants.length && product.type !== "MATERIAL") throw new Error("Өнгө зөвхөн материалд байна.");
  if (new Set(variants.map((item) => item.colorId)).size !== variants.length) throw new Error("Нэг өнгийг давхар нэмсэн байна.");
  if (variants.length) {
    const colorIds = new Set((await colorRepo.listColors()).map((item) => item.id));
    if (variants.some((item) => !colorIds.has(item.colorId))) throw new Error("Өнгө олдсонгүй.");
  }
  if (product.brandId && !(await brandRepo.listBrands()).some((item) => item.id === product.brandId)) throw new Error("Брэнд олдсонгүй.");
  const before = originalId ? (await fileRepo.listFilesByProductIds([originalId], "PRODUCT_IMAGE")).map((file) => file.path) : [];
  await transaction(async (tx) => {
    const values = {
      categoryId,
      brandId: product.brandId ?? null,
      name: product.name,
      description: product.description,
      price: product.price,
      stock: variants.length ? variants.reduce((sum, item) => sum + item.stock, 0) : product.stock,
      availability: product.availability,
      leadDays: product.leadDays ?? null,
      originId,
    };
    const id = originalId ?? product.id;
    if (originalId) {
      await productRepo.updateProduct(id, values, tx);
    } else {
      if (await productRepo.productIdExists(id, tx))
        throw new Error("Энэ ID-тай бараа аль хэдийн байна.");
      await productRepo.insertProducts([{ id, ...values }], tx);
    }
    const typeId = await fileTypeRepo.findFileTypeId("PRODUCT_IMAGE", tx);
    if (!typeId) throw new Error("Файлын төрөл олдсонгүй.");
    await fileRepo.deleteFilesByProduct(id, "PRODUCT_IMAGE", tx);
    await fileRepo.insertFiles(
      product.images.map((path, position) => ({ typeId, productId: id, path, position })),
      tx,
    );

    const existing = await variantRepo.listVariantsByProductIds([id], tx);
    for (const [position, item] of variants.entries()) {
      const current = existing.find((variant) => variant.colorId === item.colorId);
      const values = { number: item.number ?? null, stock: item.stock, position };
      if (current) await variantRepo.updateVariant(current.id, values, tx);
      else await variantRepo.insertVariants([{ productId: id, colorId: item.colorId, ...values }], tx);
    }
    await variantRepo.deleteVariants(
      existing.filter((variant) => !variants.some((item) => item.colorId === variant.colorId)).map((variant) => variant.id),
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

export async function setProductActive(id: string, isActive: boolean) {
  await productRepo.updateProduct(id, { isActive });
}

// Өнгөтэй барааны үлдэгдэл өнгө бүрээр (засах цонхноос) өөрчлөгдөнө.
export async function setProductStock(id: string, stock: number) {
  if ((await variantRepo.listVariantsByProductIds([id])).length) throw new Error("Өнгө тус бүрийн үлдэгдлийг засах цонхноос өөрчилнө үү.");
  await productRepo.updateProduct(id, {
    stock: Math.max(0, Math.floor(stock)),
  });
}

// ---- Ангилал (админ) ----

export type CategoryInput = {
  id?: string;
  type: ProductType;
  parentId: string | null;
  name: string;
  originId: string | null;
  isActive: boolean;
};

const pgErrorCode = (error: unknown) => {
  const value = error as { code?: string; cause?: { code?: string } } | null;
  return value?.code ?? value?.cause?.code;
};

// 2 түвшин: эцэг нь заавал дээд түвшний, ижил төрлийн ангилал. Гарал үүсэл зөвхөн материалын дэд ангилалд.
export async function saveCategory(input: CategoryInput) {
  const name = input.name.trim();
  if (!name) throw new Error("Нэрээ бөглөнө үү.");

  const all = await categoryRepo.listCategories();
  const current = input.id ? all.find((item) => item.id === input.id) : undefined;
  if (input.id && !current) throw new Error("Ангилал олдсонгүй.");
  const type = current?.typeCode ?? input.type;
  const parent = input.parentId ? all.find((item) => item.id === input.parentId) : undefined;
  if (input.parentId) {
    if (!parent || parent.typeCode !== type || parent.parentId || parent.id === current?.id) throw new Error("Эцэг ангилал буруу байна.");
    if (current && all.some((item) => item.parentId === current.id)) {
      throw new Error("Дэд ангилалтай ангиллыг өөр ангиллын дэд болгох боломжгүй.");
    }
  }
  const parentId = parent?.id ?? null;
  // Материалын аль ч түвшний ангилал гарал үүсэлтэй байж болно (гар урлалд утгагүй).
  const originId = type === "MATERIAL" ? input.originId : null;
  if (originId && !(await originRepo.listOrigins()).some((item) => item.id === originId)) throw new Error("Гарал үүсэл олдсонгүй.");
  const siblings = all.filter((item) => item.typeCode === type && item.parentId === parentId && item.id !== current?.id);
  const lastPosition = siblings.reduce((max, item) => Math.max(max, item.position + 1), 0);

  try {
    await transaction(async (tx) => {
      if (current) {
        const moved = current.parentId !== parentId;
        await categoryRepo.updateCategory(
          current.id,
          { name, parentId, originId, isActive: input.isActive, ...(moved ? { position: lastPosition } : {}) },
          tx,
        );
        // Шинэ гарал үүсэл: энэ ангиллын, мөн өөрийн гарал үүсэлгүй дэд ангиллуудын бараа дагана.
        if (originId && originId !== current.originId) {
          const inherit = all.filter((item) => item.parentId === current.id && !item.originId).map((item) => item.id);
          await productRepo.updateOriginByCategories([current.id, ...inherit], originId, tx);
        }
        return;
      }
      const typeRow = (await categoryTypeRepo.listCategoryTypes(tx)).find((item) => item.code === type);
      if (!typeRow) throw new Error("Ангиллын төрөл олдсонгүй.");
      await categoryRepo.insertCategories([{ typeId: typeRow.id, parentId, name, originId, isActive: input.isActive, position: lastPosition }], tx);
    });
  } catch (error) {
    if (pgErrorCode(error) === "23505") throw new Error(`«${name}» нэртэй ангилал энэ түвшинд аль хэдийн байна.`);
    throw error;
  }
}

export async function setCategoryActive(id: string, isActive: boolean) {
  await categoryRepo.updateCategory(id, { isActive });
}

// Дэд ангилал эсвэл бараатай (устгасан бараа ч) ангиллыг устгахгүй — оронд нь нууна.
export async function deleteCategory(id: string) {
  const [all, counts] = await Promise.all([categoryRepo.listCategories(), productRepo.countProductsByCategory()]);
  if (all.some((item) => item.parentId === id)) throw new Error("Дэд ангилалтай тул устгах боломжгүй.");
  if (counts.some((item) => item.categoryId === id && item.linked > 0)) throw new Error("Бараатай тул устгах боломжгүй. Нууж болно.");
  try {
    await categoryRepo.deleteCategory(id);
  } catch (error) {
    if (pgErrorCode(error) === "23503") throw new Error("Холбоотой өгөгдөлтэй тул устгах боломжгүй. Нууж болно.");
    throw error;
  }
}

// ---- Гарал үүсэл (админ) ----

export async function saveOrigin(input: { id?: string; name: string }) {
  const name = input.name.trim();
  if (!name) throw new Error("Нэрээ бөглөнө үү.");
  try {
    if (input.id) {
      await originRepo.updateOrigin(input.id, { name });
      return;
    }
    const lastPosition = (await originRepo.listOrigins()).reduce((max, item) => Math.max(max, item.position + 1), 0);
    await originRepo.insertOrigins([{ name, position: lastPosition }]);
  } catch (error) {
    if (pgErrorCode(error) === "23505") throw new Error(`«${name}» гарал үүсэл аль хэдийн байна.`);
    throw error;
  }
}

export async function setOriginActive(id: string, isActive: boolean) {
  await originRepo.updateOrigin(id, { isActive });
}

// Ангилал эсвэл бараа (устгасан ч) ашиглаж буй бол устгахгүй — оронд нь нууна.
export async function deleteOrigin(id: string) {
  const [categories, counts] = await Promise.all([categoryRepo.listCategories(), productRepo.countProductsByOrigin()]);
  if (categories.some((item) => item.originId === id)) throw new Error("Ангилалд ашиглагдаж байгаа тул устгах боломжгүй.");
  if (counts.some((item) => item.originId === id && item.linked > 0)) throw new Error("Бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.");
  try {
    await originRepo.deleteOrigin(id);
  } catch (error) {
    if (pgErrorCode(error) === "23503") throw new Error("Холбоотой өгөгдөлтэй тул устгах боломжгүй. Нууж болно.");
    throw error;
  }
}

// ---- Брэнд (админ) ----

// Нэр том жижиг үсэг ялгалгүй давхардахгүй («alize» ≠ шинэ брэнд).
export async function saveBrand(input: { id?: string; name: string }) {
  const name = input.name.trim();
  if (!name) throw new Error("Нэрээ бөглөнө үү.");
  const brands = await brandRepo.listBrands();
  if (input.id && !brands.some((item) => item.id === input.id)) throw new Error("Брэнд олдсонгүй.");
  if (brands.some((item) => item.id !== input.id && item.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`«${name}» брэнд аль хэдийн байна.`);
  }
  try {
    if (input.id) await brandRepo.updateBrand(input.id, { name });
    else await brandRepo.insertBrands([{ name }]);
  } catch (error) {
    if (pgErrorCode(error) === "23505") throw new Error(`«${name}» брэнд аль хэдийн байна.`);
    throw error;
  }
}

export async function setBrandActive(id: string, isActive: boolean) {
  await brandRepo.updateBrand(id, { isActive });
}

// FK нь set null тул DB саад болохгүй — бараа (устгасан ч) ашиглаж буй бол энд хорино, оронд нь нууна.
export async function deleteBrand(id: string) {
  const counts = await productRepo.countProductsByBrand();
  if (counts.some((item) => item.brandId === id && item.linked > 0)) throw new Error("Бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.");
  await brandRepo.deleteBrand(id);
}

// ---- Өнгө (админ) ----

export async function saveColor(input: { id?: string; name: string; hex: string }) {
  const name = input.name.trim();
  const hex = input.hex.trim().toUpperCase();
  if (!name) throw new Error("Нэрээ бөглөнө үү.");
  if (!/^#[0-9A-F]{6}$/.test(hex)) throw new Error("Өнгөний код буруу байна (#RRGGBB).");
  const colors = await colorRepo.listColors();
  if (input.id && !colors.some((item) => item.id === input.id)) throw new Error("Өнгө олдсонгүй.");
  if (colors.some((item) => item.id !== input.id && item.name.toLowerCase() === name.toLowerCase())) throw new Error(`«${name}» өнгө аль хэдийн байна.`);
  try {
    if (input.id) await colorRepo.updateColor(input.id, { name, hex });
    else await colorRepo.insertColors([{ name, hex, position: colors.reduce((max, item) => Math.max(max, item.position + 1), 0) }]);
  } catch (error) {
    if (pgErrorCode(error) === "23505") throw new Error(`«${name}» өнгө аль хэдийн байна.`);
    throw error;
  }
}

export async function setColorActive(id: string, isActive: boolean) {
  await colorRepo.updateColor(id, { isActive });
}

// Хувилбарт (устгасан бараанд ч) ашиглагдаж буй бол устгахгүй — оронд нь нууна.
export async function deleteColor(id: string) {
  if ((await variantRepo.countProductsByColor()).some((item) => item.colorId === id && item.linked > 0)) {
    throw new Error("Бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.");
  }
  try {
    await colorRepo.deleteColor(id);
  } catch (error) {
    if (pgErrorCode(error) === "23503") throw new Error("Бараанд ашиглагдаж байгаа тул устгах боломжгүй. Нууж болно.");
    throw error;
  }
}
