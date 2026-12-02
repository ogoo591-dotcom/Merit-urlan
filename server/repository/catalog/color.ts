import "server-only";

import { asc, eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdColor } from "@/server/db/schema";

// md_color
export type Color = typeof mdColor.$inferSelect;
export type NewColor = typeof mdColor.$inferInsert;

export async function insertColors(rows: NewColor[], db: DbExecutor = getDb()): Promise<Color[]> {
  if (rows.length === 0) return [];
  return db.insert(mdColor).values(rows).returning();
}

export function listColors(db: DbExecutor = getDb()): Promise<Color[]> {
  return db.select().from(mdColor).orderBy(asc(mdColor.position), asc(mdColor.name));
}

export async function updateColor(id: string, values: Partial<NewColor>, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdColor).set(values).where(eq(mdColor.id, id));
}

export async function deleteColor(id: string, db: DbExecutor = getDb()): Promise<void> {
  await db.delete(mdColor).where(eq(mdColor.id, id));
}
