import "server-only";
import "./env.js";
import { createClient } from "@supabase/supabase-js";

function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi di raihhub/.env.local");
  return { url, key };
}

/** Klien khusus endpoint Auth (daftar, masuk, refresh, cek token). Dibuat baru per pemanggilan. */
export function authClient() {
  const { url, key } = config();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Klien data atas nama user: setiap request membawa JWT user, sehingga Row Level
 * Security berlaku (role `authenticated`), bukan hak akses service role.
 */
export function userClient(accessToken) {
  if (!accessToken) throw new Error("userClient membutuhkan access token user");
  const { url, key } = config();
  return createClient(url, key, { accessToken: async () => accessToken });
}
