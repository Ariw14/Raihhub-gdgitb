import { createClient } from "@supabase/supabase-js";

function connectSupabase() {
  try {
    return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
      ...(process.env.VERCEL === "1" && {
        global: {
          fetch: (url, options = {}) => {
            const timeout = AbortSignal.timeout(8_000);
            const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
            return fetch(url, { ...options, signal });
          },
        },
      }),
    });
  } catch {
    console.error("[Config] Periksa SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment scraper.");
    return null;
  }
}

export const sb = connectSupabase();

export function createAuthClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
