import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { serverEnv } from "@/server/env";

// Service role-той Supabase client (RLS-ийг алгасна) — зөвхөн сервер, зөвхөн Storage-д.
let client: SupabaseClient | undefined;

export function storageClient() {
  if (!client) {
    const env = serverEnv("storage");
    client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
