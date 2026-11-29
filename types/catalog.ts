// Бараа, материалын төрлүүд (client, server хоёуланд).

export type ProductType = "HANDMADE" | "MATERIAL";
// Админд харагдах нэр. Ерөнхий нэр нь «Бүтээгдэхүүн», нийтийн сайтад HANDMADE нь «Бүтээгдэхүүн» хэвээр (store-paths.ts).
export const productTypeLabels: Record<ProductType, string> = { HANDMADE: "Гар урлал", MATERIAL: "Материал" };
export type Availability = "ready" | "made_to_order";

// Шүүлтүүрийн өнгө. Бараанд түлхүүрийг нь хадгална (colors: ["red", "white"]).
export const productColors = {
  red: { label: "Улаан", hex: "#D9473F" },
  pink: { label: "Ягаан", hex: "#EE9AB4" },
  orange: { label: "Улбар шар", hex: "#F08A3E" },
  yellow: { label: "Шар", hex: "#F3CF4A" },
  green: { label: "Ногоон", hex: "#5DAA66" },
  blue: { label: "Цэнхэр", hex: "#6BB4E3" },
  purple: { label: "Нил ягаан", hex: "#A78BD0" },
  brown: { label: "Бор", hex: "#9A6644" },
  beige: { label: "Шаргал", hex: "#E7D3B6" },
  white: { label: "Цагаан", hex: "#FFFFFF" },
  gray: { label: "Саарал", hex: "#A3A3A6" },
  black: { label: "Хар", hex: "#2F2A2B" },
  multi: { label: "Алаг", hex: "conic-gradient(#D9473F, #F3CF4A, #5DAA66, #6BB4E3, #A78BD0, #D9473F)" },
} as const;
export type ColorKey = keyof typeof productColors;

// Материалын 2 үндсэн ангилал.
export const materialCategories = ["Нэхмэлийн утас", "Туслах материал"] as const;

export type StoreProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  // Ангиллын нэр (дэлгэцэнд). Шүүлт, URL-д id: categoryId = өөрийн ангилал, topCategoryId = дээд ангилал.
  category: string;
  categoryId?: string;
  topCategoryId?: string;
  type: ProductType;
  stock: number;
  availability: Availability;
  // Захиалгаар хийх бол хэдэн хоногт бэлэн болох.
  leadDays?: number;
  // Ангилал доторх дэд ангилал (жишээ нь "Даавуун утас", "Дэгээ зүү").
  subcategory?: string;
  brand?: string;
  colors?: ColorKey[];
  // Зөвхөн материалд: origin = нэр (дэлгэцэнд), originId = md_origin.id (шүүлт, URL).
  origin?: string;
  originId?: string;
  // Админд: false = дэлгүүрээс нуусан (жагсаалт, шууд линк, захиалгад гарахгүй).
  isActive?: boolean;
};

export type ProductSort = "default" | "price_asc" | "price_desc" | "name";

// Админы барааны хүснэгтийн эрэмбэлэх баганууд (URL ?sort=price.desc).
export const adminProductSorts = ["createdAt", "name", "price", "stock"] as const;
export type AdminProductSort = (typeof adminProductSorts)[number];

export type CatalogFilters = {
  type: ProductType;
  // Дээд эсвэл дэд ангиллын id (URL ?category=<id>).
  categoryId?: string;
  brands?: string[];
  colors?: ColorKey[];
  // md_origin.id-ууд (URL ?origin=<id>).
  origins?: string[];
  availability?: Availability[];
  minPrice?: number;
  maxPrice?: number;
  query?: string;
  sort?: ProductSort;
  page?: number;
  perPage?: number;
};

export type FacetOption = { value: string; label: string; count: number; swatch?: string };

export type Catalog = {
  items: StoreProduct[];
  total: number;
  page: number;
  pageCount: number;
  perPage: number;
  categories: Array<FacetOption & { subcategories: FacetOption[] }>;
  facets: { brands: FacetOption[]; colors: FacetOption[]; origins: FacetOption[]; availability: FacetOption[] };
};

// md_category-ийн мод (2 түвшин). Дэлгүүрийн drawer, шүүлтүүр, барааны форм, админы ангиллын хуудас ашиглана.
export type CategoryNode = {
  id: string;
  type: ProductType;
  parentId: string | null;
  name: string;
  position: number;
  isActive: boolean;
  origin?: OriginRef;
  children: CategoryNode[];
};

// productCount: идэвхтэй бараа. linkedCount: устгасан барааг оруулсан (FK restrict тул устгахад саад болно).
export type AdminCategoryNode = Omit<CategoryNode, "children"> & {
  productCount: number;
  linkedCount: number;
  children: AdminCategoryNode[];
};

export type CategoryTrees = Record<ProductType, CategoryNode[]>;

// md_origin (Хятад, Турк …): position = drawer-ийн дараалал.
export type OriginRef = { id: string; name: string; position: number };
export type OriginOption = OriginRef & { isActive: boolean };
// categoryCount/productCount: ашиглаж буй; linkedCount: устгасан барааг оруулсан (FK тул устгахад саад).
export type AdminOrigin = OriginOption & { categoryCount: number; productCount: number; linkedCount: number };
