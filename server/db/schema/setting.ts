import { sql } from "drizzle-orm";
import { check, integer, pgTable, text } from "drizzle-orm/pg-core";

import { timestamps } from "../columns";

// Сайтын холбоо барих тохиргоо (админ → Тохиргоо). Ганц мөр (id = 1); хоосон талбарын товч сайтад гарахгүй.
export const mdSiteSetting = pgTable(
  "md_site_setting",
  {
    id: integer().primaryKey().default(1),
    phone: text().notNull().default(""),
    address: text().notNull().default(""),
    facebookUrl: text().notNull().default(""),
    instagramUrl: text().notNull().default(""),
    ...timestamps,
  },
  (t) => [check("md_site_setting_single_row", sql`${t.id} = 1`)],
).enableRLS();
