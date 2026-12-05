import "server-only";

import { asc, desc, eq, inArray } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { finBankAccount } from "@/server/db/schema";

// fin_bank_account
export type BankAccountRow = typeof finBankAccount.$inferSelect;
export type NewBankAccount = typeof finBankAccount.$inferInsert;

export function listBankAccounts(db: DbExecutor = getDb()): Promise<BankAccountRow[]> {
  return db.select().from(finBankAccount).orderBy(desc(finBankAccount.isActive), asc(finBankAccount.createdAt));
}

export function listBankAccountsByIds(ids: string[], db: DbExecutor = getDb()): Promise<BankAccountRow[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db.select().from(finBankAccount).where(inArray(finBankAccount.id, ids));
}

export async function findBankAccount(id: string, db: DbExecutor = getDb()): Promise<BankAccountRow | undefined> {
  const [row] = await db.select().from(finBankAccount).where(eq(finBankAccount.id, id));
  return row;
}

export async function findActiveBankAccount(db: DbExecutor = getDb()): Promise<BankAccountRow | undefined> {
  const [row] = await db.select().from(finBankAccount).where(eq(finBankAccount.isActive, true));
  return row;
}

export async function insertBankAccount(row: NewBankAccount, db: DbExecutor = getDb()): Promise<BankAccountRow> {
  const [created] = await db.insert(finBankAccount).values(row).returning();
  return created;
}

export async function updateBankAccount(id: string, values: Partial<NewBankAccount>, db: DbExecutor = getDb()): Promise<void> {
  await db.update(finBankAccount).set(values).where(eq(finBankAccount.id, id));
}

// Идэвхтэйг солихын өмнө (ганц идэвхтэй — unique index).
export async function deactivateBankAccounts(db: DbExecutor = getDb()): Promise<void> {
  await db.update(finBankAccount).set({ isActive: false }).where(eq(finBankAccount.isActive, true));
}

export async function deleteBankAccount(id: string, db: DbExecutor = getDb()): Promise<void> {
  await db.delete(finBankAccount).where(eq(finBankAccount.id, id));
}
