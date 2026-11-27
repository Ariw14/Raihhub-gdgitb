import "server-only";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { authClient } from "./supabase";

/** URL panel admin (domain scraper). Lokal default :5001, produksi wajib SCRAPER_ADMIN_URL. */
export function scraperAdminOrigin() {
  const fallback = process.env.NODE_ENV === "production" ? "https://raihhubscraper.vercel.app" : "http://localhost:5001";
  return (process.env.SCRAPER_ADMIN_URL || process.env.SCRAPER_URL || fallback).replace(/\/+$/, "");
}

export async function isAdmin(userId) {
  const { data } = await authClient().from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role === "admin";
}

/**
 * Buat kode sekali pakai (60 detik) untuk berpindah ke domain scraper. Yang disimpan hanya
 * sha256(kode); token sesi Supabase tidak pernah keluar dari server web.
 * Bila kode gagal dibuat (mis. migrasi 011 belum jalan), admin tetap diarahkan ke domain
 * scraper, ke halaman login admin langsung, bukan dibiarkan masuk ke web utama.
 * @returns {Promise<string>} URL tujuan admin.
 */
export async function createAdminHandoffUrl(userId) {
  const code = crypto.randomBytes(32).toString("base64url");
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  const { error } = await authClient()
    .from("admin_sso_codes")
    .insert({ code_hash: codeHash, user_id: userId, expires_at: new Date(Date.now() + 60_000).toISOString() });
  if (error) {
    console.error("[Admin SSO] Gagal membuat kode (sudah jalankan migrasi 011?):", error.message);
    return `${scraperAdminOrigin()}/admin/login?sso=gagal`;
  }
  return `${scraperAdminOrigin()}/admin/auth/callback?code=${code}`;
}

/** Admin tidak boleh memakai web Raih: setiap halaman dashboard/onboarding mengalihkannya ke panel. */
export async function redirectAdminAway(profile) {
  if (profile?.role === "admin") redirect(await createAdminHandoffUrl(profile.id));
}
