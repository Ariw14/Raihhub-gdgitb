import "server-only";
import "./env.js";
import { createClient } from "@supabase/supabase-js";

export const PKCE_COOKIE = "rh_pkce";
/** Halaman tujuan setelah OAuth. Disimpan di cookie karena redirect URL harus persis sama
 * dengan daftar Supabase (query `?next=` membuatnya tidak cocok → jatuh ke Site URL). */
export const OAUTH_NEXT_COOKIE = "rh_oauth_next";
const PKCE_MAX_AGE = 10 * 60;

/** Origin publik aplikasi untuk redirect OAuth (harus terdaftar di Supabase → Auth → URL Configuration). */
export function publicOrigin(request) {
  const configured = process.env.APP_URL;
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {}
  }
  return request.nextUrl.origin;
}

/**
 * Klien Supabase alur PKCE. Hanya code verifier yang disimpan (cookie httpOnly 10 menit);
 * sesi hasil tukar kode ditulis sendiri lewat writeSession().
 */
export function pkceClient(store) {
  const isVerifier = (key) => key.endsWith("-code-verifier");
  const storage = {
    getItem: (key) => (isVerifier(key) ? store.get(PKCE_COOKIE)?.value ?? null : null),
    setItem: (key, value) => {
      if (!isVerifier(key)) return;
      store.set(PKCE_COOKIE, value, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/auth",
        maxAge: PKCE_MAX_AGE,
      });
    },
    removeItem: (key) => {
      if (isVerifier(key)) store.delete(PKCE_COOKIE);
    },
  };
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { flowType: "pkce", storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
