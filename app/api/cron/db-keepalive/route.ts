import { timingSafeEqual } from "node:crypto";

import { serverEnv } from "@/server/env";
import { pingDatabase } from "@/server/services/settings/queries";

// Vercel Cron (vercel.json, өдөрт 1) → DB-г идэвхтэй байлгана. Vercel "Authorization: Bearer <CRON_SECRET>" илгээнэ.
export const dynamic = "force-dynamic";

function validSecret(header: string | null) {
  const expected = Buffer.from(`Bearer ${serverEnv("cron").CRON_SECRET}`);
  const received = Buffer.from(header ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: Request) {
  if (!validSecret(request.headers.get("authorization"))) return new Response("Unauthorized", { status: 401 });

  try {
    await pingDatabase();
  } catch (error) {
    console.error("DB keepalive алдаа", error);
    return new Response("Error", { status: 500 });
  }
  return new Response("ok");
}
