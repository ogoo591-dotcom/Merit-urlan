import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "../columns";
import { mdProduct } from "./catalog";
import { mdCourse } from "./course";
import { mdPattern } from "./pattern";

// Storage-ийн файлын төрөл. Bucket-ийг төрлөөс мэднэ: PATTERN_FILE = private, бусад нь media (public).
export type FileType = "PRODUCT_IMAGE" | "COURSE_COVER" | "COURSE_IMAGE" | "PATTERN_COVER" | "PATTERN_FILE";

export const enumFileType = pgTable("enum_file_type", {
  id: uuid().primaryKey().defaultRandom(),
  code: text().$type<FileType>().notNull().unique(),
  name: text().notNull(),
}).enableRLS();

// Storage дахь файл бүр (bucket доторх зам). Эзэмшигч нь бараа, сургалт, схемийн яг нэг нь; эзэмшигч устахад мөр дагаж устна.
export const mdFile = pgTable(
  "md_file",
  {
    id: uuid().primaryKey().defaultRandom(),
    typeId: uuid()
      .notNull()
      .references(() => enumFileType.id, { onDelete: "restrict" }),
    productId: uuid().references(() => mdProduct.id, { onDelete: "cascade" }),
    courseId: text().references(() => mdCourse.id, { onDelete: "cascade" }),
    patternId: text().references(() => mdPattern.id, { onDelete: "cascade" }),
    path: text().notNull(),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [
    check("md_file_owner_check", sql`num_nonnulls(product_id, course_id, pattern_id) = 1`),
    index().on(t.productId, t.position),
    index().on(t.courseId, t.position),
    index().on(t.patternId, t.position),
  ],
).enableRLS();
