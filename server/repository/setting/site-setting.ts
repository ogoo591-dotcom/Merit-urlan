import "server-only";

import { eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdSiteSetting } from "@/server/db/schema";

// md_site_setting (ганц мөр, id = 1)
export type SiteSettingRow = typeof mdSiteSetting.$inferSelect;
type SiteSettingFields = Pick<SiteSettingRow, "phone" | "address" | "facebookUrl" | "instagramUrl">;

export async function findSiteSetting(db: DbExecutor = getDb()): Promise<SiteSettingRow | undefined> {
  const [row] = await db.select().from(mdSiteSetting).where(eq(mdSiteSetting.id, 1));
  return row;
}

export async function saveSiteSetting(fields: SiteSettingFields, db: DbExecutor = getDb()): Promise<void> {
  await db
    .insert(mdSiteSetting)
    .values({ id: 1, ...fields })
    .onConflictDoUpdate({ target: mdSiteSetting.id, set: { ...fields, updatedAt: new Date() } });
}
