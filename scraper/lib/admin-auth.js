// Admin auth middleware untuk scraper Express
// Autentikasi via Supabase JWT + cek role admin di tabel profiles

import { sb } from "./supabase.js";

const MAIN_WEB_URL = process.env.MAIN_WEB_URL || "https://raihhub-gdgitb.vercel.app";

/**
 * Middleware: verifikasi JWT Supabase dari cookie atau Authorization header,
 * lalu pastikan user memiliki role 'admin' di tabel profiles.
 * - Jika belum login   → redirect ke web utama /login
 * - Jika bukan admin   → redirect ke web utama /home
 * - Jika admin         → lanjut ke handler berikutnya, tambahkan req.adminUser
 */
export async function requireAdminUser(req, res, next) {
  // Ambil token dari cookie session atau header Authorization
  const token =
    req.cookies?.["sb-access-token"] ||
    (req.headers.authorization || "").replace(/^Bearer\s+/i, "");

  if (!token) {
    return res.redirect(`${MAIN_WEB_URL}/login?redirect=${encodeURIComponent(req.originalUrl)}`);
  }

  // Verifikasi token ke Supabase
  const { data: authData, error: authError } = await sb.auth.getUser(token);
  if (authError || !authData?.user) {
    return res.redirect(`${MAIN_WEB_URL}/login?redirect=${encodeURIComponent(req.originalUrl)}`);
  }

  // Cek role admin di tabel profiles
  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("role, full_name")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return res.redirect(`${MAIN_WEB_URL}/home`);
  }

  req.adminUser = { ...authData.user, full_name: profile.full_name };
  next();
}

/**
 * API middleware: kembalikan JSON 401/403 (tidak redirect) untuk endpoint API.
 */
export async function requireAdminApi(req, res, next) {
  const token =
    req.cookies?.["sb-access-token"] ||
    (req.headers.authorization || "").replace(/^Bearer\s+/i, "");

  if (!token) {
    return res.status(401).json({ error: "Autentikasi diperlukan" });
  }

  const { data: authData, error: authError } = await sb.auth.getUser(token);
  if (authError || !authData?.user) {
    return res.status(401).json({ error: "Token tidak valid atau kedaluwarsa" });
  }

  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("role, full_name")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return res.status(403).json({ error: "Akses ditolak: bukan admin" });
  }

  req.adminUser = { ...authData.user, full_name: profile.full_name };
  next();
}
