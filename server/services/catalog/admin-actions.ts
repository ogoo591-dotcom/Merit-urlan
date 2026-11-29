"use server";

import { requireAdmin } from "@/server/auth";
import { runAdminAction, runAdminForm } from "@/server/shared/admin-action";
import { errorMessage, int, money, text } from "@/server/shared/form";
import { isUuid } from "@/server/shared/uuid";
import { getAdminProduct } from "@/server/services/catalog/queries";
import {
  deleteCategory,
  deleteOrigin,
  deleteProduct,
  newProductId,
  saveCategory,
  saveOrigin,
  saveProduct,
  setCategoryActive,
  setOriginActive,
  setProductActive,
  setProductStock,
} from "@/server/services/catalog/service";
import {
  createImageUploadUrls,
  findMissingImages,
  imageContentTypes,
  imagePathFromUrl,
  isImagePathIn,
  removeImages,
  type ImageContentType,
  type SignedImageUpload,
} from "@/server/storage/images";
import { productColors, type Availability, type ColorKey, type ProductType, type StoreProduct } from "@/types/catalog";
import type { FormState } from "@/types/forms";

const maxImages = 8;
const productFolder = (id: string) => `products/${id}`;

// Хадгалахын өмнө: барааны id-г тодорхойлж, шинэ зураг бүрт media bucket-ийн signed upload URL өгнө.
export async function prepareProductImagesAction(input: {
  originalId?: string;
  contentTypes: string[];
}): Promise<{ id: string; uploads: SignedImageUpload[] } | { error: string }> {
  await requireAdmin();
  const contentTypes = input.contentTypes.filter((type): type is ImageContentType => type in imageContentTypes);
  if (!contentTypes.length || contentTypes.length !== input.contentTypes.length || contentTypes.length > maxImages) {
    return { error: "Зөвхөн JPG, PNG, WEBP зураг, 8 хүртэл оруулна." };
  }
  try {
    const id = input.originalId ? (await getAdminProduct(input.originalId))?.id : newProductId();
    if (!id) return { error: "Бараа олдсонгүй." };
    return { id, uploads: await createImageUploadUrls(productFolder(id), contentTypes) };
  } catch (error) {
    return { error: errorMessage(error, "Зураг хуулахад бэлтгэж чадсангүй.") };
  }
}

// Dialog-оос дуудна: амжилттай бол { ok: true } (dialog хаагдаж, runAdminForm cache шинэчилнэ).
// keepImages = үлдээх зургийн URL, uploadedImages = browser-ийн дөнгөж upload хийсэн bucket доторх зам.
export async function saveProductAction(_state: FormState, formData: FormData): Promise<FormState> {
  const type = text(formData, "type") as ProductType;
  const originalId = text(formData, "originalId", 100) || undefined;
  // Шинэ бараанд id-г prepareProductImagesAction өгнө (зураг заавал тул үргэлж байна).
  const id = originalId ?? text(formData, "id", 60);
  const uploadedRaw = formData.getAll("uploadedImages").map(String);
  const uploaded = uploadedRaw.filter((path) => isImagePathIn(productFolder(id), path));

  const result = await runAdminForm(async () => {
    const name = text(formData, "name", 120);
    const availability = text(formData, "availability") as Availability;
    const price = money(formData, "price");
    const stock = int(formData, "stock");
    const leadDays = int(formData, "leadDays");
    const originId = text(formData, "originId", 60);
    // Дэд ангилал сонгосон бол түүнийг, үгүй бол ангиллыг барааны ангилал болгоно (service төрлийг шалгана).
    const categoryId = text(formData, "subcategoryId", 60) || text(formData, "categoryId", 60);
    const brand = text(formData, "brand", 60);
    const colors = [...new Set(formData.getAll("colors").map(String))].filter((key): key is ColorKey => key in productColors);

    if (!name || !categoryId) return "Нэр, ангиллаа бөглөнө үү.";
    if (!["HANDMADE", "MATERIAL"].includes(type)) return "Төрөл буруу байна.";
    if (!["ready", "made_to_order"].includes(availability)) return "Бэлэн байдал буруу байна.";
    if (!Number.isFinite(price) || price < 0) return "Үнэ буруу байна.";
    if (!Number.isInteger(stock) || stock < 0) return "Үлдэгдэл 0 эсвэл түүнээс их бүхэл тоо байна.";
    if (availability === "made_to_order" && (!Number.isInteger(leadDays) || leadDays < 1)) {
      return "Захиалгаар хийх бол бэлэн болох хоногийг оруулна уу.";
    }

    // Үлдээх зураг нь тухайн барааных байх ёстой; шинэ зураг манай өгсөн хавтаст, bucket-д байх ёстой.
    const existing = originalId ? ((await getAdminProduct(originalId))?.images ?? []) : [];
    const kept = formData
      .getAll("keepImages")
      .map(String)
      .filter((url) => existing.includes(url))
      .map(imagePathFromUrl);
    if (uploaded.length !== uploadedRaw.length) return "Зургийн мэдээлэл буруу байна. Дахин оролдоно уу.";
    if ((await findMissingImages(uploaded)).length) return "Зураг бүрэн хуулагдаагүй байна. Дахин оролдоно уу.";
    const images = [...kept, ...uploaded].slice(0, maxImages);
    if (!images.length) return "Дор хаяж нэг зураг оруулна уу.";
    if (!isUuid(id)) return "Барааны мэдээлэл буруу байна. Дахин оролдоно уу.";

    const product: StoreProduct = {
      id,
      name,
      description: text(formData, "description", 2000),
      price,
      images,
      category: "",
      type,
      stock,
      availability,
      ...(availability === "made_to_order" ? { leadDays } : {}),
      ...(brand ? { brand } : {}),
      ...(colors.length ? { colors } : {}),
      ...(type === "MATERIAL" && originId ? { originId } : {}),
    };
    await saveProduct(product, categoryId, originalId);
  });
  // Хадгалагдаагүй бол дөнгөж upload хийсэн зургийг устгана (result нь requireAdmin давсны дараа л ирнэ).
  if (result?.error) await removeImages(uploaded);
  return result ?? { ok: true };
}

export async function updateStockAction(formData: FormData) {
  const stock = int(formData, "stock");
  if (!Number.isInteger(stock) || stock < 0) return;
  await runAdminAction(() => setProductStock(String(formData.get("id")), stock), "/");
}

export async function setProductActiveAction(id: string, isActive: boolean) {
  await runAdminAction(() => setProductActive(String(id), Boolean(isActive)), "/");
}

export async function deleteProductAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await runAdminAction(() => (id ? deleteProduct(id) : Promise.resolve()), "/");
}

// ---- Ангилал ----

export async function saveCategoryAction(_state: FormState, formData: FormData): Promise<FormState> {
  const result = await runAdminForm(async () => {
    const type = text(formData, "type") as ProductType;
    if (!["HANDMADE", "MATERIAL"].includes(type)) return "Төрөл буруу байна.";
    await saveCategory({
      id: text(formData, "id", 60) || undefined,
      type,
      parentId: text(formData, "parentId", 60) || null,
      name: text(formData, "name", 80),
      originId: text(formData, "originId", 60) || null,
      isActive: formData.get("isActive") === "on",
    });
  });
  return result ?? { ok: true };
}

export async function setCategoryActiveAction(id: string, isActive: boolean) {
  await runAdminAction(() => setCategoryActive(String(id), Boolean(isActive)), "/");
}

// Бараа, дэд ангилалтай бол UI-д товч идэвхгүй; service дахин шалгана.
export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  await runAdminAction(() => (id ? deleteCategory(id) : Promise.resolve()), "/");
}

// ---- Гарал үүсэл ----

export async function saveOriginAction(_state: FormState, formData: FormData): Promise<FormState> {
  const result = await runAdminForm(() => saveOrigin({ id: text(formData, "id", 60) || undefined, name: text(formData, "name", 40) }));
  return result ?? { ok: true };
}

export async function setOriginActiveAction(id: string, isActive: boolean) {
  await runAdminAction(() => setOriginActive(String(id), Boolean(isActive)), "/");
}

// Ашиглагдаж буй бол UI-д товч идэвхгүй; service дахин шалгана.
export async function deleteOriginAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  await runAdminAction(() => (id ? deleteOrigin(id) : Promise.resolve()), "/");
}
