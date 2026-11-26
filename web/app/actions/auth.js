"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { authClient } from "@/lib/supabase";
import { INVALID_RESET_LINK, RESET_PATH, recoveryCookieName } from "@/lib/recovery";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession, safeNext, writeSession } from "@/lib/session";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_LENGTH = 128;

function appOrigin() {
  const production = process.env.NODE_ENV === "production";
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const candidates = [process.env.APP_URL, vercelHost && `https://${vercelHost}`];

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

  return production ? null : "http://localhost:3000";
}

function readCredentials(formData, { requireMinLength = true } = {}) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!EMAIL_RE.test(email)) return { error: "Format email tidak valid.", email };
  if (!password) return { error: "Kata sandi wajib diisi.", email };
  if (requireMinLength && password.length < 8) return { error: "Kata sandi minimal 8 karakter.", email };
  if (password.length > MAX_PASSWORD_LENGTH) return { error: "Kata sandi terlalu panjang.", email };
  return { email, password };
}

function mapSupabaseAuthError(message, mode) {
  const msg = String(message || "");
  if (/rate limit|too many/i.test(msg)) {
    return "Terlalu banyak percobaan dalam waktu singkat. Tunggu beberapa menit lalu coba lagi.";
  }
  if (/registered|exists/i.test(msg)) {
    return "Email sudah terdaftar. Silakan masuk.";
  }
  if (/confirm/i.test(msg)) {
    return "Email belum dikonfirmasi. Cek kotak masuk atau folder spam email kamu.";
  }
  if (/sending|smtp|email/i.test(msg) && (mode === "register" || mode === "forgot")) {
    return "Gagal mengirim email. Coba lagi beberapa saat.";
  }
  if (/weak|password/i.test(msg) && mode === "register") {
    return "Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.";
  }
  if (mode === "forgot") {
    return "Gagal memproses permintaan reset kata sandi. Coba lagi beberapa saat.";
  }
  return mode === "login" ? "Email atau kata sandi salah." : "Gagal membuat akun. Periksa data kamu lalu coba lagi.";
}

export async function login(_prev, formData) {
  const creds = readCredentials(formData, { requireMinLength: false });
  if (creds.error) return { error: creds.error };

  const { data, error } = await authClient().auth.signInWithPassword(creds);
  if (error || !data?.session) {
    return { error: mapSupabaseAuthError(error?.message, "login") };
  }
  await writeSession(data.session);

  const { data: profile } = await authClient()
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle()
    .catch(() => ({ data: null }));

  if (profile?.role === "admin") {
    const scraperUrl = (process.env.SCRAPER_ADMIN_URL || process.env.SCRAPER_URL || "https://raihhubscraper.vercel.app").replace(/\/+$/, "");
    redirect(`${scraperUrl}/admin/auth/callback?token=${encodeURIComponent(data.session.access_token)}`);
  }

  redirect(safeNext(String(formData.get("next") || "")));
}

export async function register(_prev, formData) {
  const creds = readCredentials(formData);
  if (creds.error) return { error: creds.error };
  const fullName = String(formData.get("full_name") || "").trim().slice(0, 80);
  if (!fullName) return { error: "Nama lengkap wajib diisi." };

  const origin = appOrigin();
  if (!origin) return { error: "Alamat aplikasi belum dikonfigurasi." };

  const { data, error } = await authClient().auth.signUp({
    ...creds,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/login`,
    },
  });
  if (error) {
    return { error: mapSupabaseAuthError(error.message, "register") };
  }
  if (!data.session) {
    return { notice: "Akun dibuat. Buka tautan konfirmasi di email kamu, lalu masuk." };
  }
  await writeSession(data.session);
  redirect("/onboarding");
}

export async function logout() {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  const client = authClient();

  let revoked = false;
  if (accessToken) {
    const { error } = await client.auth.admin.signOut(accessToken).catch(() => ({ error: true }));
    revoked = !error;
  }
  if (!revoked && refreshToken) {
    const { data } = await client.auth.refreshSession({ refresh_token: refreshToken }).catch(() => ({ data: null }));
    if (data?.session?.access_token) {
      await client.auth.admin.signOut(data.session.access_token).catch(() => {});
    }
  }
  await clearSession();
  redirect("/");
}

export async function forgotPassword(_prev, formData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();

  if (!EMAIL_RE.test(email)) {
    return { error: "Format email tidak valid." };
  }

  const origin = appOrigin();
  if (!origin) return { error: "Alamat aplikasi belum dikonfigurasi." };

  const { error } = await authClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}${RESET_PATH}`,
  });

  if (error) {
    console.error("Reset password error:", error);
    return { error: mapSupabaseAuthError(error.message, "forgot") };
  }

  return {
    notice: "Jika email terdaftar, link reset kata sandi akan dikirim.",
  };
}

export async function resetPassword(_prev, formData) {
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirm_password") || "");

  if (password.length < 8) {
    return { error: "Kata sandi minimal 8 karakter." };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { error: "Kata sandi terlalu panjang." };
  }

  if (password !== confirmPassword) {
    return { error: "Konfirmasi kata sandi tidak sesuai." };
  }

  const cookieName = recoveryCookieName(formData.get("flow"));
  const store = await cookies();
  const recoverySession = cookieName && store.get(cookieName)?.value;
  if (!recoverySession) return { error: INVALID_RESET_LINK };

  const supabase = authClient();
  let sessionTokens;
  try {
    sessionTokens = JSON.parse(recoverySession);
  } catch {
    return { error: INVALID_RESET_LINK };
  }
  if (typeof sessionTokens?.access_token !== "string" || typeof sessionTokens?.refresh_token !== "string") {
    return { error: INVALID_RESET_LINK };
  }
  const { error: sessionError } = await supabase.auth.setSession(sessionTokens);
  if (sessionError) return { error: INVALID_RESET_LINK };

  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) {
    return {
      error: "Gagal mengubah kata sandi. Silakan minta link reset baru."
    };
  }

  await supabase.auth.signOut().catch(() => {});
  store.delete({ name: cookieName, path: RESET_PATH });
  await clearSession();

  redirect("/login");
}
