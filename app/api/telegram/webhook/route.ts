import { timingSafeEqual } from "node:crypto";

import { serverEnv } from "@/server/env";
import { handleTelegramMemberUpdate } from "@/server/services/courses/service";
import type { TelegramUpdate } from "@/server/telegram/client";

// Telegram → манай сервер (setWebhook: allowed_updates ["chat_member"], secret_token). scripts/telegram-webhook.ts.
// 200 бол Telegram дахин илгээхгүй; DB/Telegram алдаа бол 500 → дахин оролдоно.
function validSecret(header: string | null) {
  const expected = Buffer.from(serverEnv("telegram").TELEGRAM_WEBHOOK_SECRET);
  const received = Buffer.from(header ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  if (!validSecret(request.headers.get("x-telegram-bot-api-secret-token"))) return new Response("Unauthorized", { status: 401 });

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (update?.chat_member) {
    try {
      await handleTelegramMemberUpdate(update.chat_member);
    } catch (error) {
      console.error("Telegram webhook алдаа", error);
      return new Response("Error", { status: 500 });
    }
  }
  return new Response("ok");
}
