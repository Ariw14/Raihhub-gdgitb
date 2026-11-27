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
  const production = process.env.NODE_ENV === "production";
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const candidates = [process.env.APP_URL, vercelHost && `https://${vercelHost}`, request.nextUrl.origin];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (!["http:", "https:"].includes(url.protocol)) continue;
      const host = url.hostname.replace(/\.$/, "");
      const loopback = /(^|\.)localhost$|^127\.|^0\.0\.0\.0$|^\[::1\]$/i.test(host);
      if (production && (url.protocol !== "https:" || loopback)) continue;
      return url.origin;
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
