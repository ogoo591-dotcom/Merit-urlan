import "server-only";

import { eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdPerson } from "@/server/db/schema";

// md_person
export type Person = typeof mdPerson.$inferSelect;
type PersonFields = Partial<Pick<Person, "lastName" | "firstName" | "phone">>;

export async function findPersonByUserId(userId: string, db: DbExecutor = getDb()): Promise<Person | null> {
  const [person] = await db.select().from(mdPerson).where(eq(mdPerson.userId, userId)).limit(1);
  return person ?? null;
}

// Зөвхөн өгсөн талбаруудыг шинэчилнэ (checkout зөвхөн утсыг хадгална). Дор хаяж нэг талбар өгнө.
export async function upsertPerson(userId: string, fields: PersonFields, db: DbExecutor = getDb()): Promise<Person> {
  const set = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as PersonFields;
  const [person] = await db
    .insert(mdPerson)
    .values({ userId, ...set })
    .onConflictDoUpdate({ target: mdPerson.userId, set })
    .returning();
  return person;
}
