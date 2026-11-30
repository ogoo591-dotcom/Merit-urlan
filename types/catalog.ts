// Бараа, материалын төрлүүд (client, server хоёуланд).

export type ProductType = "HANDMADE" | "MATERIAL";
// Админд харагдах нэр. Ерөнхий нэр нь «Бүтээгдэхүүн», нийтийн сайтад HANDMADE нь «Бүтээгдэхүүн» хэвээр (store-paths.ts).
export const productTypeLabels: Record<ProductType, string> = { HANDMADE: "Гар урлал", MATERIAL: "Материал" };
export type Availability = "READY" | "MADE_TO_ORDER";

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
  // brand = нэр (нуусан брэндийнх ирэхгүй), brandId = md_brand.id (админы форм).
  brand?: string;
  brandId?: string;
  // Өнгөтэй материал: өнгө бүр өөрийн үлдэгдэлтэй (stock = нийлбэр). Хоосон бол stock-оор зарна.
  variants?: ProductVariant[];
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
  // md_color.id-ууд (URL ?color=<id>) — тухайн өнгийн хувилбартай бараа.
  colors?: string[];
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

// md_brand: нуусан брэнд дэлгүүрт (карт, шүүлтүүр) харагдахгүй.
export type BrandOption = { id: string; name: string; isActive: boolean };
export type AdminBrand = BrandOption & { productCount: number; linkedCount: number };

// md_color: материалын өнгө (hex = өнгөний дугуй). Нуусан өнгө дэлгүүрийн шүүлтүүрт гарахгүй.
export type ColorOption = { id: string; name: string; hex: string; isActive: boolean };
export type AdminColor = ColorOption & { productCount: number; linkedCount: number };
// md_product_variant + өнгө. number = брэндийн өнгөний дугаар (#55).
export type ProductVariant = { id: string; colorId: string; colorName: string; hex: string; number?: string; stock: number };
export const variantLabel = (variant: { colorName: string; number?: string }) =>
  variant.number ? `${variant.colorName} #${variant.number}` : variant.colorName;
