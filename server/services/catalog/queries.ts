import "server-only";

import { tableOffset, type Paged, type TableQuery } from "@/lib/table-query";
import * as brandRepo from "@/server/repository/catalog/brand";
import * as categoryRepo from "@/server/repository/catalog/category";
import * as originRepo from "@/server/repository/catalog/origin";
import * as productRepo from "@/server/repository/catalog/product";
import * as productColorRepo from "@/server/repository/catalog/product-color";
import * as productImageRepo from "@/server/repository/catalog/product-image";
import { publicImageUrl } from "@/server/storage/images";
import {
  productColors,
  type AdminCategoryNode,
  type AdminOrigin,
  type AdminProductSort,
  type Availability,
  type Catalog,
  type CatalogFilters,
  type CategoryNode,
  type CategoryTrees,
  type ColorKey,
  type OriginOption,
  type ProductSort,
  type ProductType,
  type StoreProduct,
} from "@/types/catalog";

// Бараа, материал унших. DB-ийн мөрийг (md_product + ангилал, брэнд, зураг, өнгө) StoreProduct хэлбэр рүү угсарна.
// Барааны тоо цөөн (хэдэн зуу) тул шүүлт, facet тооллыг санах ойд хийнэ; олширвол repository/catalog/product-search.ts руу шилжүүлнэ.

async function toStoreProducts(
  rows: productRepo.Product[],
  loadedCategories?: categoryRepo.CategoryWithType[],
): Promise<StoreProduct[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [categories, brands, origins, images, colors] = await Promise.all([
    loadedCategories ?? categoryRepo.listCategories(),
    brandRepo.listBrands(),
    originRepo.listOrigins(),
    productImageRepo.listImagesByProductIds(ids),
    productColorRepo.listColorsByProductIds(ids),
  ]);
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const brandById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const originById = new Map(origins.map((origin) => [origin.id, origin.name]));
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
    (image) => image.productId,
    (image) => publicImageUrl(image.path),
  );
  const colorsOf = group(
    colors,
    (color) => color.productId,
    (color) => color.colorKey,
  );

  return rows.map((row) => {
    const own = categoryById.get(row.categoryId);
    if (!own) throw new Error(`Барааны ангилал олдсонгүй: ${row.id}`);
    const parent = own.parentId ? categoryById.get(own.parentId) : undefined;
    const brand = row.brandId ? brandById.get(row.brandId) : undefined;
    const itemColors = (colorsOf.get(row.id) ?? []) as ColorKey[];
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
      ...(brand ? { brand } : {}),
      ...(itemColors.length ? { colors: itemColors } : {}),
      ...(row.originId ? { originId: row.originId, origin: originById.get(row.originId) } : {}),
      isActive: row.isActive,
    };
  });
}

// Дэлгүүрийн жагсаалт: нуусан ангилал (эсвэл эцэг нь нуусан) доторх бараа харагдахгүй. Шууд линк (getProduct) ажиллана.
async function loadProducts(type?: ProductType) {
  const [rows, categories] = await Promise.all([productRepo.listProducts({ type }), categoryRepo.listCategories()]);
  const byId = new Map(categories.map((category) => [category.id, category]));
  const shown = (id: string) => {
    const own = byId.get(id);
    const parent = own?.parentId ? byId.get(own.parentId) : undefined;
    return !!own?.isActive && (!parent || parent.isActive);
  };
  return toStoreProducts(rows.filter((row) => shown(row.categoryId)), categories);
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

// Барааны форм: ангиллын мод, гарал үүсэл (нуусныг оруулна) ба брэндийн санал болгох жагсаалт.
export async function getProductFormOptions(): Promise<{ categories: CategoryTrees; brands: string[]; origins: OriginOption[] }> {
  const [categories, brands, origins] = await Promise.all([categoryRepo.listCategories(), brandRepo.listBrands(), originRepo.listOrigins()]);
  return { categories: toCategoryTrees(categories, origins, true), brands: brands.map((brand) => brand.name), origins: origins.map(toOriginOption) };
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
  ready: "Бэлэн",
  made_to_order: "Захиалгаар",
};

function countBy(
  items: StoreProduct[],
  pick: (item: StoreProduct) => string[] | string | undefined,
) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const values = pick(item);
    for (const value of Array.isArray(values) ? values : values ? [values] : [])
      counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

// Жагсаалтын хуудас: ангилал, шүүлтүүр, эрэмбэ, хуудаслалт. Шүүлтүүрийн тоо нь сонгосон ангилал дотроо тоологдоно.
export async function getCatalog(filters: CatalogFilters): Promise<Catalog> {
  const perPage = filters.perPage ?? 12;
  const ofType = await loadProducts(filters.type);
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
      has(filters.origins, item.originId) &&
      has(filters.availability, item.availability) &&
      (!filters.colors?.length ||
        filters.colors.some((color) => item.colors?.includes(color))) &&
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

  const colorCounts = countBy(scope, (item) => item.colors);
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
      colors: (Object.keys(productColors) as ColorKey[])
        .filter((key) => colorCounts.has(key))
        .map((key) => ({
          value: key,
          label: productColors[key].label,
          count: colorCounts.get(key)!,
          swatch: productColors[key].hex,
        })),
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

export async function getProduct(id: string): Promise<StoreProduct | null> {
  const row = await productRepo.findProduct(id);
  return row ? (await toStoreProducts([row]))[0] : null;
}
