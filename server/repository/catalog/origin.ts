import "server-only";

import { asc, eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdOrigin } from "@/server/db/schema";

// md_origin
export type Origin = typeof mdOrigin.$inferSelect;
export type NewOrigin = typeof mdOrigin.$inferInsert;

export async function insertOrigins(rows: NewOrigin[], db: DbExecutor = getDb()): Promise<Origin[]> {
  if (rows.length === 0) return [];
  return db.insert(mdOrigin).values(rows).returning();
}

export function listOrigins(db: DbExecutor = getDb()): Promise<Origin[]> {
  return db.select().from(mdOrigin).orderBy(asc(mdOrigin.position), asc(mdOrigin.name));
}

export async function updateOrigin(id: string, values: Partial<NewOrigin>, db: DbExecutor = getDb()) {
  await db.update(mdOrigin).set(values).where(eq(mdOrigin.id, id));
}

export async function deleteOrigin(id: string, db: DbExecutor = getDb()) {
  await db.delete(mdOrigin).where(eq(mdOrigin.id, id));
}
