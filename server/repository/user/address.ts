import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdAddress } from "@/server/db/schema";

// md_address
export type Address = typeof mdAddress.$inferSelect;
type AddressFields = Pick<Address, "district" | "khoroo" | "detail" | "lat" | "lng">;

export async function findDefaultAddress(personId: string, db: DbExecutor = getDb()): Promise<Address | null> {
  const [address] = await db
    .select()
    .from(mdAddress)
    .where(and(eq(mdAddress.personId, personId), eq(mdAddress.isDefault, true)))
    .limit(1);
  return address ?? null;
}

// Үндсэн хаяг байвал засна, байхгүй бол үндсэн болгож нэмнэ.
export async function saveDefaultAddress(personId: string, fields: AddressFields, db: DbExecutor = getDb()): Promise<void> {
  const updated = await db
    .update(mdAddress)
    .set(fields)
    .where(and(eq(mdAddress.personId, personId), eq(mdAddress.isDefault, true)))
    .returning({ id: mdAddress.id });
  if (!updated.length) await db.insert(mdAddress).values({ personId, ...fields, isDefault: true });
}

export async function deleteDefaultAddress(personId: string, db: DbExecutor = getDb()): Promise<void> {
  await db.delete(mdAddress).where(and(eq(mdAddress.personId, personId), eq(mdAddress.isDefault, true)));
}
