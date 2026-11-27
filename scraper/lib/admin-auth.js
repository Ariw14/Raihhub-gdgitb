// Autentikasi panel admin di domain scraper.
// Sesi = cookie `raih_admin` bertanda tangan HMAC (uid + kedaluwarsa), dibuat setelah
// SSO kode sekali pakai dari web utama atau login langsung di /admin/login.
// Role admin dicek ulang ke tabel profiles di SETIAP request, jadi mencabut role berlaku seketika.

import crypto from "node:crypto";
import { sb } from "./supabase.js";

export const MAIN_WEB_URL = (
  process.env.MAIN_WEB_URL ||
  (process.env.NODE_ENV === "production" || process.env.VERCEL === "1"
    ? "https://raihhub-gdgitb.vercel.app"
    : "http://localhost:3000")
).replace(/\/+$/, "");

export const SESSION_COOKIE = "raih_admin";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.SCRAPER_ADMIN_SECRET;
  return secret && secret.length >= 16 ? secret : null;
}

const sign = (payload, secret) => crypto.createHmac("sha256", secret).update(payload).digest("base64url");

export function createSessionValue(userId, now = Date.now()) {
  const secret = sessionSecret();
  if (!secret) return null;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: now + SESSION_TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function readSessionValue(value, now = Date.now()) {
  const secret = sessionSecret();
  if (!secret || typeof value !== "string") return null;
  const [payload, mac] = value.split(".");
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof uid !== "string" || !UUID_RE.test(uid) || typeof exp !== "number" || exp < now) return null;
    return uid;
  } catch {
    return null;
  }
}

export function setSessionCookie(res, userId) {
  const value = createSessionValue(userId);
  if (!value) return false;
  res.cookie(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
    path: "/admin",
  });
  return true;
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, { path: "/admin" });
}

export const isUuid = (v) => typeof v === "string" && UUID_RE.test(v);

export const isBannedUser = (authUser) =>
  Boolean(authUser?.banned_until && new Date(authUser.banned_until) > new Date());

/** @returns {Promise<{status: "ok"|"anon"|"forbidden", user?: object}>} */
async function resolveAdmin(req) {
  const uid = readSessionValue(req.cookies?.[SESSION_COOKIE]);
  if (!uid) return { status: "anon" };
  if (!sb) return { status: "forbidden" };
  const [{ data: profile, error }, authRes] = await Promise.all([
    sb.from("profiles").select("role, full_name").eq("id", uid).maybeSingle(),
    sb.auth.admin.getUserById(uid).catch(() => ({ data: null })),
  ]);
  if (error || profile?.role !== "admin" || isBannedUser(authRes?.data?.user)) {
    return { status: "forbidden" };
  }
  return { status: "ok", user: { id: uid, full_name: profile.full_name || "Admin" } };
}

/** Halaman: belum login → /login web utama; bukan admin → /home web utama. */
export async function requireAdminUser(req, res, next) {
  if (!sessionSecret()) return res.status(503).send("Panel admin belum dikonfigurasi (ADMIN_SESSION_SECRET).");
  const result = await resolveAdmin(req);
  if (result.status === "anon") {
    // Baru saja SSO tapi cookie tidak terbaca → jangan kembali ke web (loop), tampilkan login panel.
    return res.redirect(req.query?.sso === "1" ? "/admin/login?sso=gagal" : `${MAIN_WEB_URL}/login`);
  }
  if (result.status === "forbidden") {
    clearSessionCookie(res);
    return res.redirect(`${MAIN_WEB_URL}/home`);
  }
  req.adminUser = result.user;
  next();
}

/** API JSON: 401/403 tanpa redirect. */
export async function requireAdminApi(req, res, next) {
  if (!sessionSecret()) return res.status(503).json({ error: "Panel admin belum dikonfigurasi" });
  const result = await resolveAdmin(req);
  if (result.status === "anon") return res.status(401).json({ error: "Autentikasi diperlukan" });
  if (result.status === "forbidden") return res.status(403).json({ error: "Akses ditolak: bukan admin" });
  req.adminUser = result.user;
  next();
}
