import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdDeliveryFee } from "@/server/db/schema";

// md_delivery_fee
export type DeliveryFeeRow = typeof mdDeliveryFee.$inferSelect;
type DeliveryFeeFields = Pick<DeliveryFeeRow, "district" | "fee" | "isActive">;

export function listDeliveryFees(db: DbExecutor = getDb()): Promise<DeliveryFeeRow[]> {
  return db.select().from(mdDeliveryFee);
}

// Идэвхтэй дүүрэг/аймгийн мөр (fee null байж болно), хаалттай/байхгүй бол null.
export async function findActiveDeliveryFee(district: string, db: DbExecutor = getDb()): Promise<{ fee: number | null } | null> {
  const [row] = await db
    .select({ fee: mdDeliveryFee.fee })
    .from(mdDeliveryFee)
    .where(and(eq(mdDeliveryFee.district, district), eq(mdDeliveryFee.isActive, true)));
  return row ?? null;
}

export async function saveDeliveryFee(fields: DeliveryFeeFields, db: DbExecutor = getDb()): Promise<void> {
  await db
    .insert(mdDeliveryFee)
    .values(fields)
    .onConflictDoUpdate({ target: mdDeliveryFee.district, set: { fee: fields.fee, isActive: fields.isActive, updatedAt: new Date() } });
}
