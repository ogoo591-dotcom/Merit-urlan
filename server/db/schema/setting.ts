import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, text } from "drizzle-orm/pg-core";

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

// Хүргэлтийн төлбөр дүүрэг/аймгаар (админ → Тохиргоо → Хүргэлт). Жагсаалт кодонд (types/users deliveryAreas);
// is_active = false эсвэл мөр байхгүй бол хаалттай. fee null = зөвхөн аймагт: унаанд тавьж өгнө (хөлсийг хүлээн авагч).
export const mdDeliveryFee = pgTable(
  "md_delivery_fee",
  {
    district: text().primaryKey(),
    fee: integer().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [check("md_delivery_fee_fee_check", sql`${t.fee} >= 0`)],
).enableRLS();
