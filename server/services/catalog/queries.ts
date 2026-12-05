import "server-only";

import { cache } from "react";

import { tableOffset, type Paged, type TableQuery } from "@/lib/table-query";
import * as brandRepo from "@/server/repository/catalog/brand";
import * as categoryRepo from "@/server/repository/catalog/category";
import * as colorRepo from "@/server/repository/catalog/color";
import * as originRepo from "@/server/repository/catalog/origin";
import * as productRepo from "@/server/repository/catalog/product";
import * as variantRepo from "@/server/repository/catalog/product-variant";
import * as fileRepo from "@/server/repository/file/file";
import { publicImageUrl } from "@/server/storage/images";
import {
  type AdminCategoryNode,
  type AdminBrand,
  type AdminColor,
  type ColorOption,
  type AdminOrigin,
  type BrandOption,
  type AdminProductSort,
  type Availability,
  type Catalog,
  type CatalogFilters,
  type CategoryNode,
  type CategoryTrees,
  type OriginOption,
  type ProductSort,
  type ProductType,
  type StoreProduct,
} from "@/types/catalog";

// Бараа, материал унших. DB-ийн мөрийг (md_product + ангилал, брэнд, зураг, өнгөний хувилбар) StoreProduct хэлбэр рүү угсарна.
// Барааны тоо цөөн (хэдэн зуу) тул шүүлт, facet тооллыг санах ойд хийнэ; олширвол repository/catalog/product-search.ts руу шилжүүлнэ.

async function toStoreProducts(
  rows: productRepo.Product[],
  loadedCategories?: categoryRepo.CategoryWithType[],
): Promise<StoreProduct[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [categories, brands, origins, images, variants, colors] = await Promise.all([
    loadedCategories ?? categoryRepo.listCategories(),
    brandRepo.listBrands(),
    originRepo.listOrigins(),
    fileRepo.listFilesByProductIds(ids, "PRODUCT_IMAGE"),
    variantRepo.listVariantsByProductIds(ids),
    colorRepo.listColors(),
  ]);
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  // Нуусан брэндийн нэр дэлгүүрт (карт, шүүлтүүр) гарахгүй; brandId нь админы формд.
  const brandById = new Map(brands.filter((brand) => brand.isActive).map((brand) => [brand.id, brand.name]));
  const originById = new Map(origins.map((origin) => [origin.id, origin.name]));
  const colorById = new Map(colors.map((color) => [color.id, color]));
  const variantsOf = (productId: string) =>
    variants
      .filter((variant) => variant.productId === productId)
      .map((variant) => {
        const color = colorById.get(variant.colorId)!;
        return {
          id: variant.id,
          colorId: color.id,
          colorName: color.name,
          hex: color.hex,
          ...(variant.number ? { number: variant.number } : {}),
          stock: variant.stock,
        };
      });
  const group = <T>(
    list: T[],
    key: (item: T) => string,
    value: (item: T) => string,
  ) => {
    const map = new Map<string, string[]>();
    for (const item of list)
      map.set(key(item), [...(map.get(key(item)) ?? []), value(item)]);
    return map;
  };
  const imagesOf = group(
    images,
    (image) => image.productId!,
    (image) => publicImageUrl(image.path),
  );

  return rows.map((row) => {
    const own = categoryById.get(row.categoryId);
    if (!own) throw new Error(`Барааны ангилал олдсонгүй: ${row.id}`);
    const parent = own.parentId ? categoryById.get(own.parentId) : undefined;
    const brand = row.brandId ? brandById.get(row.brandId) : undefined;
    const productVariants = variantsOf(row.id);
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      price: row.price,
      images: imagesOf.get(row.id) ?? [],
      category: (parent ?? own).name,
      categoryId: own.id,
      topCategoryId: (parent ?? own).id,
      type: own.typeCode,
      stock: row.stock,
      availability: row.availability,
      ...(row.leadDays !== null ? { leadDays: row.leadDays } : {}),
      ...(parent ? { subcategory: own.name } : {}),
      ...(row.brandId ? { brandId: row.brandId } : {}),
      ...(brand ? { brand } : {}),
      ...(row.originId ? { originId: row.originId, origin: originById.get(row.originId) } : {}),
      ...(productVariants.length ? { variants: productVariants } : {}),
      isActive: row.isActive,
    };
  });
}

// Дэлгүүрийн жагсаалт: нуусан ангилал (эсвэл эцэг нь нуусан) доторх бараа харагдахгүй. Шууд линк (getProduct) ажиллана.
// Нэг хүсэлт дотор давхар уншихгүй (React cache); CatalogView ангилалтай зэрэг эрт эхлүүлнэ (preloadCatalog).
const loadProducts = cache(async (type?: ProductType) => {
  const [rows, categories] = await Promise.all([productRepo.listProducts({ type }), categoryRepo.listCategories()]);
  const byId = new Map(categories.map((category) => [category.id, category]));
  const shown = (id: string) => {
    const own = byId.get(id);
    const parent = own?.parentId ? byId.get(own.parentId) : undefined;
    return !!own?.isActive && (!parent || parent.isActive);
  };
  return toStoreProducts(rows.filter((row) => shown(row.categoryId)), categories);
});

export function preloadCatalog(type: ProductType) {
  void loadProducts(type);
}

// ---- Ангилал ----

// Дэлгүүрт (includeHidden = false) нуусан ангилал, нуусан гарал үүсэл харагдахгүй.
function toCategoryTrees(rows: categoryRepo.CategoryWithType[], origins: originRepo.Origin[], includeHidden: boolean): CategoryTrees {
  const shown = rows.filter((row) => includeHidden || row.isActive);
  const originById = new Map(origins.filter((origin) => includeHidden || origin.isActive).map((origin) => [origin.id, origin]));
  const node = (row: categoryRepo.CategoryWithType): CategoryNode => ({
    id: row.id,
    type: row.typeCode,
    parentId: row.parentId,
    name: row.name,
    position: row.position,
    isActive: row.isActive,
    ...(row.originId && originById.has(row.originId) ? { origin: toOriginRef(originById.get(row.originId)!) } : {}),
    children: shown.filter((child) => child.parentId === row.id).map(node),
  });
  const tops = shown.filter((row) => !row.parentId).map(node);
  return { HANDMADE: tops.filter((top) => top.type === "HANDMADE"), MATERIAL: tops.filter((top) => top.type === "MATERIAL") };
}

const toOriginRef = (origin: originRepo.Origin) => ({ id: origin.id, name: origin.name, position: origin.position });
const toOriginOption = (origin: originRepo.Origin): OriginOption => ({ ...toOriginRef(origin), isActive: origin.isActive });

// Дэлгүүр (drawer, шүүлтүүр): зөвхөн идэвхтэй ангилал, position-оор эрэмбэлсэн.
export async function getStoreCategories(): Promise<CategoryTrees> {
  const [rows, origins] = await Promise.all([categoryRepo.listCategories(), originRepo.listOrigins()]);
  return toCategoryTrees(rows, origins, false);
}

// Дэлгүүрийн «Улс» шүүлтүүрийн зөвшөөрөгдөх утга (идэвхтэй гарал үүсэл).
export async function getStoreOrigins(): Promise<OriginOption[]> {
  return (await originRepo.listOrigins()).filter((origin) => origin.isActive).map(toOriginOption);
}

// Админ: гарал үүсэл бүхэн, хэдэн ангилал/бараа ашиглаж буйтай нь.
export async function getAdminOrigins(): Promise<AdminOrigin[]> {
  const [origins, categories, counts] = await Promise.all([
    originRepo.listOrigins(),
    categoryRepo.listCategories(),
    productRepo.countProductsByOrigin(),
  ]);
  return origins.map((origin) => ({
    ...toOriginOption(origin),
    categoryCount: categories.filter((category) => category.originId === origin.id).length,
    productCount: counts.find((item) => item.originId === origin.id)?.active ?? 0,
    linkedCount: counts.find((item) => item.originId === origin.id)?.linked ?? 0,
  }));
}

const toBrandOption = (brand: brandRepo.Brand): BrandOption => ({ id: brand.id, name: brand.name, isActive: brand.isActive });

// Админ: брэнд бүхэн, хэдэн бараа ашиглаж буйтай нь.
export async function getAdminBrands(): Promise<AdminBrand[]> {
  const [brands, counts] = await Promise.all([brandRepo.listBrands(), productRepo.countProductsByBrand()]);
  return brands.map((brand) => ({
    ...toBrandOption(brand),
    productCount: counts.find((item) => item.brandId === brand.id)?.active ?? 0,
    linkedCount: counts.find((item) => item.brandId === brand.id)?.linked ?? 0,
  }));
}

// Админы ангиллын хуудас: нуусныг оруулж, барааны тоотой.
export async function getAdminCategories(): Promise<Record<ProductType, AdminCategoryNode[]>> {
  const [rows, counts, origins] = await Promise.all([
    categoryRepo.listCategories(),
    productRepo.countProductsByCategory(),
    originRepo.listOrigins(),
  ]);
  const countOf = new Map(counts.map((item) => [item.categoryId, item]));
  const withCounts = (node: CategoryNode): AdminCategoryNode => ({
    ...node,
    productCount: countOf.get(node.id)?.active ?? 0,
    linkedCount: countOf.get(node.id)?.linked ?? 0,
    children: node.children.map(withCounts),
  });
  const trees = toCategoryTrees(rows, origins, true);
  return { HANDMADE: trees.HANDMADE.map(withCounts), MATERIAL: trees.MATERIAL.map(withCounts) };
}

function matches(item: StoreProduct, query: string) {
  const text =
    `${item.name} ${item.category} ${item.subcategory ?? ""} ${item.brand ?? ""} ${item.description}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

export async function getProducts({
  type,
  sort = "default",
  query,
}: {
  type?: ProductType;
  sort?: ProductSort;
  query?: string;
}): Promise<StoreProduct[]> {
  const items = (await loadProducts(type)).filter(
    (item) =>
      (!type || item.type === type) &&
      (!query || matches(item, query)),
  );
  return sortItems(items, sort);
}

// Админы хүснэгт: нэг хуудас DB дээр шүүж, эрэмбэлж, хуудаслана.
export async function getAdminProducts(type: ProductType, query: TableQuery<AdminProductSort>): Promise<Paged<StoreProduct>> {
  const { rows, total } = await productRepo.listProductsPage({
    type,
    search: query.q || undefined,
    sort: { column: query.sort.id, desc: query.sort.desc },
    limit: query.size,
    offset: tableOffset(query),
  });
  return { rows: await toStoreProducts(rows), total };
}

const toColorOption = (color: colorRepo.Color): ColorOption => ({ id: color.id, name: color.name, hex: color.hex, isActive: color.isActive });

// Барааны форм: ангиллын мод, гарал үүсэл, брэнд, өнгө (нуусныг оруулна).
export async function getProductFormOptions(): Promise<{
  categories: CategoryTrees;
  brands: BrandOption[];
  origins: OriginOption[];
  colors: ColorOption[];
}> {
  const [categories, brands, origins, colors] = await Promise.all([
    categoryRepo.listCategories(),
    brandRepo.listBrands(),
    originRepo.listOrigins(),
    colorRepo.listColors(),
  ]);
  return {
    categories: toCategoryTrees(categories, origins, true),
    brands: brands.map(toBrandOption),
    origins: origins.map(toOriginOption),
    colors: colors.map(toColorOption),
  };
}

// Админ: өнгө бүхэн, хэдэн бараа ашиглаж буйтай нь.
export async function getAdminColors(): Promise<AdminColor[]> {
  const [colors, counts] = await Promise.all([colorRepo.listColors(), variantRepo.countProductsByColor()]);
  return colors.map((color) => ({
    ...toColorOption(color),
    productCount: counts.find((item) => item.colorId === color.id)?.active ?? 0,
    linkedCount: counts.find((item) => item.colorId === color.id)?.linked ?? 0,
  }));
}

function sortItems(items: StoreProduct[], sort: ProductSort) {
  if (sort === "price_asc") return items.sort((a, b) => a.price - b.price);
  if (sort === "price_desc") return items.sort((a, b) => b.price - a.price);
  if (sort === "name")
    return items.sort((a, b) => a.name.localeCompare(b.name, "mn"));
  // "Санал болгох": дууссан бараа хамгийн сүүлд.
  return items.sort((a, b) => Number(a.stock < 1) - Number(b.stock < 1));
}

const availabilityLabels: Record<Availability, string> = {
  READY: "Бэлэн",
  MADE_TO_ORDER: "Захиалгаар",
};

function countBy(
  items: StoreProduct[],
  pick: (item: StoreProduct) => string | undefined,
) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const value = pick(item);
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

// Жагсаалтын хуудас: ангилал, шүүлтүүр, эрэмбэ, хуудаслалт. Шүүлтүүрийн тоо нь сонгосон ангилал дотроо тоологдоно.
export async function getCatalog(filters: CatalogFilters): Promise<Catalog> {
  const perPage = filters.perPage ?? 12;
  const [ofType, colors] = await Promise.all([loadProducts(filters.type), colorRepo.listColors()]);
  const searched = filters.query
    ? ofType.filter((item) => matches(item, filters.query!))
    : ofType;
  // Дээд ангиллын id бол бүх дэд ангиллынх нь бараа, дэд ангиллын id бол зөвхөн тэр.
  const scope = searched.filter(
    (item) =>
      !filters.categoryId ||
      item.topCategoryId === filters.categoryId ||
      item.categoryId === filters.categoryId,
  );

  const has = <T>(list: T[] | undefined, value: T | undefined) =>
    !list?.length || (value !== undefined && list.includes(value));
  const filtered = scope.filter(
    (item) =>
      has(filters.brands, item.brand) &&
      (!filters.colors?.length || !!item.variants?.some((variant) => filters.colors!.includes(variant.colorId))) &&
      has(filters.origins, item.originId) &&
      has(filters.availability, item.availability) &&
      (filters.minPrice === undefined || item.price >= filters.minPrice) &&
      (filters.maxPrice === undefined || item.price <= filters.maxPrice),
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / perPage));
  const page = Math.min(Math.max(1, filters.page ?? 1), pageCount);
  const toOptions = (
    counts: Map<string, number>,
    label: (value: string) => string = (value) => value,
  ) =>
    [...counts].map(([value, count]) => ({
      value,
      label: label(value),
      count,
    }));

  const names = new Map<string, string>();
  for (const item of searched) {
    if (item.topCategoryId) names.set(item.topCategoryId, item.category);
    if (item.categoryId && item.subcategory) names.set(item.categoryId, item.subcategory);
  }
  return {
    items: sortItems(filtered, filters.sort ?? "default").slice(
      (page - 1) * perPage,
      page * perPage,
    ),
    total: filtered.length,
    page,
    pageCount,
    perPage,
    // value = ангиллын id, label = нэр.
    categories: toOptions(
      countBy(searched, (item) => item.topCategoryId),
      (id) => names.get(id) ?? id,
    ).map((category) => ({
      ...category,
      subcategories: toOptions(
        countBy(
          searched.filter(
            (item) => item.topCategoryId === category.value && item.subcategory,
          ),
          (item) => item.categoryId,
        ),
        (id) => names.get(id) ?? id,
      ),
    })),
    facets: {
      brands: toOptions(countBy(scope, (item) => item.brand)).sort((a, b) =>
        a.label.localeCompare(b.label),
      ),
      // value = md_color.id; нуусан өнгө шүүлтүүрт гарахгүй. Дараалал нь md_color.position.
      colors: colors
        .filter((color) => color.isActive)
        .map((color) => ({
          value: color.id,
          label: color.name,
          swatch: color.hex,
          count: scope.filter((item) => item.variants?.some((variant) => variant.colorId === color.id)).length,
        }))
        .filter((option) => option.count > 0),
      // value = md_origin.id, label = нэр.
      origins: toOptions(
        countBy(scope, (item) => item.originId),
        (id) => scope.find((item) => item.originId === id)?.origin ?? id,
      ),
      availability: toOptions(
        countBy(scope, (item) => item.availability),
        (value) => availabilityLabels[value as Availability],
      ),
    },
  };
}

export async function searchProducts(
  query: string,
  limit = 5,
): Promise<StoreProduct[]> {
  const trimmed = query.trim().slice(0, 80);
  return trimmed
    ? (await loadProducts())
        .filter((item) => matches(item, trimmed))
        .slice(0, limit)
    : [];
}

// Админ (засах): нуусан бараа ч олдоно.
export async function getAdminProduct(id: string): Promise<StoreProduct | null> {
  const row = await productRepo.findAdminProduct(id);
  return row ? (await toStoreProducts([row]))[0] : null;
}

// generateMetadata ба хуудас нэг хүсэлтэд нэг л удаа уншина.
export const getProduct = cache(async (id: string): Promise<StoreProduct | null> => {
  const row = await productRepo.findProduct(id);
  return row ? (await toStoreProducts([row]))[0] : null;
});
