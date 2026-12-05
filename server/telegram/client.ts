import "server-only";

import { serverEnv } from "@/server/env";

// Telegram Bot API (https://core.telegram.org/bots/api) — fetch-ээр, SDK-гүй. Бот channel-ийн админ байх ёстой.

export class TelegramError extends Error {
  constructor(
    message: string,
    readonly code: number,
  ) {
    super(message);
  }
}

export type TelegramUser = { id: number; is_bot: boolean; first_name: string; last_name?: string; username?: string };
export type ChatInviteLink = { invite_link: string; name?: string; expire_date?: number; member_limit?: number };
export type ChatMember = { status: "creator" | "administrator" | "member" | "restricted" | "left" | "kicked"; user: TelegramUser } & Record<string, unknown>;
export type ChatMemberUpdated = {
  chat: { id: number; type: string; title?: string };
  from: TelegramUser;
  date: number;
  old_chat_member: ChatMember;
  new_chat_member: ChatMember;
  invite_link?: ChatInviteLink;
};
export type TelegramUpdate = { update_id: number; chat_member?: ChatMemberUpdated };

async function call<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const { TELEGRAM_BOT_TOKEN } = serverEnv("telegram");
  const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as { ok: boolean; result?: T; description?: string; error_code?: number } | null;
  if (!data?.ok) throw new TelegramError(data?.description ?? `Telegram ${method} ${response.status}`, data?.error_code ?? response.status);
  return data.result as T;
}

let botId: number | undefined;
async function getBotId() {
  botId ??= (await call<TelegramUser>("getMe")).id;
  return botId;
}

// Нэг хүн, хугацаатай линк. name нь Telegram-ийн админ цэсэнд харагдана (≤32 тэмдэгт).
export function createInviteLink(chatId: string, options: { name: string; expiresAt: Date }) {
  return call<ChatInviteLink>("createChatInviteLink", {
    chat_id: chatId,
    name: options.name.slice(0, 32),
    expire_date: Math.floor(options.expiresAt.getTime() / 1000),
    member_limit: 1,
  });
}

export async function revokeInviteLink(chatId: string, inviteLink: string) {
  await call("revokeChatInviteLink", { chat_id: chatId, invite_link: inviteLink });
}

// Хасах: unban хийх хүртэл ямар ч линкээр дахин орж чадахгүй.
export async function banMember(chatId: string, userId: number) {
  await call("banChatMember", { chat_id: chatId, user_id: userId });
}

export async function unbanMember(chatId: string, userId: number) {
  await call("unbanChatMember", { chat_id: chatId, user_id: userId, only_if_banned: true });
}

// Гаргах ч дараа нь зөв линкээр орж болно (ban + unban).
export async function kickMember(chatId: string, userId: number) {
  await banMember(chatId, userId);
  await unbanMember(chatId, userId);
}

// Админы маягтын «Шалгах»: channel-ийн нэр, бот линк үүсгэх, хасах эрхтэй эсэх.
export async function inspectChannel(chatId: string) {
  const [chat, member] = await Promise.all([
    call<{ id: number; type: string; title?: string }>("getChat", { chat_id: chatId }),
    getBotId().then((id) => call<ChatMember>("getChatMember", { chat_id: chatId, user_id: id })),
  ]);
  return {
    title: chat.title ?? String(chat.id),
    isAdmin: member.status === "administrator",
    canInvite: member.status === "administrator" && member.can_invite_users === true,
    canRestrict: member.status === "administrator" && member.can_restrict_members === true,
  };
}
