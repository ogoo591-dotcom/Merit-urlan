import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { timestamps, visibility } from "../columns";
import type { Availability, ProductType } from "../../../types/catalog";

// Ангиллын төрөл (HANDMADE | MATERIAL = апп-ын ProductType). /handmade ба /materials route-тэй холбоотой тул шинээр нэмбэл код өөрчлөгдөнө.
export const enumCategoryType = pgTable("enum_category_type", {
  id: uuid().primaryKey().defaultRandom(),
  code: text().$type<ProductType>().notNull().unique(),
  name: text().notNull(),
}).enableRLS();

// Материалын гарал үүсэл (Хятад, Турк …) — админ /admin/categories-оос нэмнэ. position = drawer-ийн дараалал.
export const mdOrigin = pgTable("md_origin", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull().unique(),
  position: integer().notNull().default(0),
  isActive: boolean().notNull().default(true),
  ...timestamps,
}).enableRLS();

// parent_id байвал дэд ангилал (эцэгтэйгээ ижил төрөлтэй байхыг service шалгана). Бараа хамгийн нарийн түвшний ангиллыг заана.
export const mdCategory = pgTable(
  "md_category",
  {
    id: uuid().primaryKey().defaultRandom(),
    parentId: uuid().references((): AnyPgColumn => mdCategory.id, { onDelete: "restrict" }),
    typeId: uuid()
      .notNull()
      .references(() => enumCategoryType.id, { onDelete: "restrict" }),
    name: text().notNull(),
    position: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    // Материалын ангиллын гарал үүсэл (дэд ангиллынх нь drawer-т «Хятад утас / Турк утас» бүлэг). Барааных үүнээс авна.
    originId: uuid().references(() => mdOrigin.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [
    // Дэлгүүрийн URL-д ангиллын id (?category=<id>). Нэг түвшинд ижил нэр давхардахгүй (хэрэглэгч андуурна).
    unique("md_category_type_id_parent_id_name_unique").on(t.typeId, t.parentId, t.name).nullsNotDistinct(),
    index().on(t.parentId),
  ],
).enableRLS();

export const mdBrand = pgTable("md_brand", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull().unique(),
  isActive: boolean().notNull().default(true),
  ...timestamps,
}).enableRLS();

// Бараа ба материал (төрлийг ангиллаас нь мэднэ). id = uuid (URL /handmade/<id>, зургийн хавтас). origin_id зөвхөн материалд.
export const mdProduct = pgTable(
  "md_product",
  {
    id: uuid().primaryKey().defaultRandom(),
    categoryId: uuid()
      .notNull()
      .references(() => mdCategory.id, { onDelete: "restrict" }),
    brandId: uuid().references(() => mdBrand.id, { onDelete: "set null" }),
    name: text().notNull(),
    description: text().notNull().default(""),
    price: integer().notNull(),
    stock: integer().notNull().default(0),
    availability: text().$type<Availability>().notNull().default("READY"),
    leadDays: integer(),
    originId: uuid().references(() => mdOrigin.id, { onDelete: "restrict" }),
    ...visibility,
    ...timestamps,
  },
  (t) => [
    check("md_product_price_check", sql`price >= 0`),
    // Зэрэг захиалахад сүүлийн ширхэгийг давхар зарахаас DB өөрөө хамгаална.
    check("md_product_stock_check", sql`stock >= 0`),
    check("md_product_availability_check", sql`availability in ('READY', 'MADE_TO_ORDER')`),
    check("md_product_lead_days_check", sql`(availability = 'MADE_TO_ORDER') = (lead_days is not null)`),
    index().on(t.categoryId),
    index().on(t.brandId),
  ],
).enableRLS();

// Материалын өнгө — админ /admin/categories (Материал таб)-аас нэмнэ. hex = дэлгүүрийн өнгөний дугуй.
export const mdColor = pgTable(
  "md_color",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull().unique(),
    hex: text().notNull(),
    position: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  () => [check("md_color_hex_check", sql`hex ~ '^#[0-9A-Fa-f]{6}$'`)],
).enableRLS();

// Өнгөтэй материалын хувилбар: өнгө бүр өөрийн үлдэгдэлтэй, үнэ нь барааных. Хувилбартай бараанд md_product.stock = нийлбэр.
export const mdProductVariant = pgTable(
  "md_product_variant",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => mdProduct.id, { onDelete: "cascade" }),
    colorId: uuid()
      .notNull()
      .references(() => mdColor.id, { onDelete: "restrict" }),
    // Брэндийн өнгөний дугаар (Alize #55 г.м.), заавал биш.
    number: text(),
    stock: integer().notNull().default(0),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [
    check("md_product_variant_stock_check", sql`stock >= 0`),
    unique("md_product_variant_product_id_color_id_unique").on(t.productId, t.colorId),
    index().on(t.colorId),
  ],
).enableRLS();
