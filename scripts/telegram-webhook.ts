// Telegram ботын webhook-ийг тохируулна. Token, secret-ийг .env.local-аас (эсвэл shell-ийн env, тэр нь давуу) уншина.
//   npm run telegram:webhook -- info
//   npm run telegram:webhook -- set https://dev.meritstudio.mn/api/telegram/webhook?x-vercel-protection-bypass=…
//   npm run telegram:webhook -- delete
async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // Prod: env-ийг shell-ээр дамжуулна.
  }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN алга");

  const call = async (method: string, params: Record<string, unknown> = {}) => {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = (await response.json()) as { ok: boolean; result?: unknown; description?: string };
    if (!data.ok) throw new Error(`${method}: ${data.description}`);
    return data.result;
  };

  const [command, url] = process.argv.slice(2);
  const me = (await call("getMe")) as { username: string };
  console.log("Бот:", `@${me.username}`);

  if (command === "set") {
    if (!url?.startsWith("https://")) throw new Error("https:// хаяг өгнө үү");
    if (!secret) throw new Error("TELEGRAM_WEBHOOK_SECRET алга");
    // chat_member анхдагчаар ирдэггүй тул заавал жагсаана.
    await call("setWebhook", { url, secret_token: secret, allowed_updates: ["chat_member"], drop_pending_updates: true });
    console.log("✓ Webhook тохирлоо");
  } else if (command === "delete") {
    await call("deleteWebhook", { drop_pending_updates: true });
    console.log("✓ Webhook устлаа");
  } else if (command !== "info") {
    throw new Error("Команд: info | set <url> | delete");
  }

  const info = (await call("getWebhookInfo")) as { url: string; pending_update_count: number; last_error_message?: string; allowed_updates?: string[] };
  // URL-ийн query (bypass нууц) хэвлэхгүй.
  console.log("URL:", info.url ? info.url.split("?")[0] : "(тохируулаагүй)");
  console.log("allowed_updates:", info.allowed_updates?.join(", ") ?? "(анхдагч)");
  console.log("Хүлээгдэж буй:", info.pending_update_count, info.last_error_message ? `| Сүүлийн алдаа: ${info.last_error_message}` : "");
}

main().catch((error) => {
  console.error("✗", error instanceof Error ? error.message : error);
  process.exit(1);
});
