import "server-only";

import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdTelegramInvite } from "@/server/db/schema";

// md_telegram_invite
export type TelegramInvite = typeof mdTelegramInvite.$inferSelect;
export type NewTelegramInvite = typeof mdTelegramInvite.$inferInsert;

const ofMember = (userId: string, courseId: string) => and(eq(mdTelegramInvite.userId, userId), eq(mdTelegramInvite.courseId, courseId));

export async function insertInvite(row: NewTelegramInvite, db: DbExecutor = getDb()): Promise<TelegramInvite> {
  const [invite] = await db.insert(mdTelegramInvite).values(row).returning();
  return invite;
}

export async function findInviteByLink(inviteLink: string, db: DbExecutor = getDb()): Promise<TelegramInvite | null> {
  const [invite] = await db.select().from(mdTelegramInvite).where(eq(mdTelegramInvite.inviteLink, inviteLink)).limit(1);
  return invite ?? null;
}

export function listMemberInvites(userId: string, courseId: string, db: DbExecutor = getDb()): Promise<TelegramInvite[]> {
  return db.select().from(mdTelegramInvite).where(ofMember(userId, courseId)).orderBy(desc(mdTelegramInvite.createdAt));
}

// Админы «Гишүүд» хуудас: хуудсан дээрх хэрэглэгчдийн бүх линк.
export function listInvitesByCourseAndUsers(courseId: string, userIds: string[], db: DbExecutor = getDb()): Promise<TelegramInvite[]> {
  if (userIds.length === 0) return Promise.resolve([]);
  return db
    .select()
    .from(mdTelegramInvite)
    .where(and(eq(mdTelegramInvite.courseId, courseId), inArray(mdTelegramInvite.userId, userIds)))
    .orderBy(desc(mdTelegramInvite.createdAt));
}

// Хасагдсан Telegram аккаунт (бусад линкээр дахин орох гэвэл webhook дахин хасна).
export async function isRemovedTelegramUser(chatId: string, telegramUserId: number, db: DbExecutor = getDb()): Promise<boolean> {
  const count = await db.$count(
    mdTelegramInvite,
    and(eq(mdTelegramInvite.chatId, chatId), eq(mdTelegramInvite.telegramUserId, telegramUserId), isNotNull(mdTelegramInvite.removedAt)),
  );
  return count > 0;
}

export async function markJoined(
  id: string,
  user: { telegramUserId: number; telegramUsername: string | null; telegramName: string },
  db: DbExecutor = getDb(),
): Promise<void> {
  await db
    .update(mdTelegramInvite)
    .set({ ...user, joinedAt: new Date() })
    .where(and(eq(mdTelegramInvite.id, id), isNull(mdTelegramInvite.joinedAt)));
}

export async function setMemberRemoved(userId: string, courseId: string, removedBy: string | null, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdTelegramInvite).set({ removedAt: new Date(), removedBy }).where(ofMember(userId, courseId));
}

export async function clearMemberRemoved(userId: string, courseId: string, db: DbExecutor = getDb()): Promise<void> {
  await db.update(mdTelegramInvite).set({ removedAt: null, removedBy: null }).where(ofMember(userId, courseId));
}
