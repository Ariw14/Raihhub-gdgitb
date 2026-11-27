import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authClient } from "./supabase";
import { measure } from "./performance";
import { safeNext } from "./domain/safe-next.mjs";

export const ACCESS_COOKIE = "rh_at";
export const REFRESH_COOKIE = "rh_rt";
/** Ada = user memilih "Tetap masuk 30 hari"; tidak ada = cookie sesi (hilang saat browser ditutup). */
export const REMEMBER_COOKIE = "rh_keep";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const EXPIRY_SKEW_MS = 15_000;
const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

function readClaims(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

const sessionCandidate = cache(async () => {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  const hasRefresh = Boolean(store.get(REFRESH_COOKIE)?.value);
  const claims = accessToken ? readClaims(accessToken) : null;
  const expiresAt = typeof claims?.exp === "number" ? claims.exp * 1000 : 0;
  if (expiresAt - EXPIRY_SKEW_MS < Date.now()) return { hasRefresh };
  const userId = typeof claims?.sub === "string" && UUID_RE.test(claims.sub) ? claims.sub : null;
  return { accessToken, hasRefresh, userId };
});

/**
 * Hanya boleh dipanggil dari Server Action / Route Handler (yang boleh menulis cookie).
 * `remember` undefined = pertahankan pilihan sebelumnya (dipakai saat refresh token).
 */
export async function writeSession(session, { remember } = {}) {
  const store = await cookies();
  const keep = remember ?? Boolean(store.get(REMEMBER_COOKIE)?.value);
  const { maxAge, ...sessionOnly } = cookieOptions;
  const options = keep ? cookieOptions : sessionOnly;
  store.set(ACCESS_COOKIE, session.access_token, options);
  store.set(REFRESH_COOKIE, session.refresh_token, options);
  if (keep) store.set(REMEMBER_COOKIE, "1", cookieOptions);
  else store.delete(REMEMBER_COOKIE);
}

export async function clearSession() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete(REMEMBER_COOKIE);
}

/**
 * Sesi dari cookie httpOnly. Hasil: { user, accessToken } | { needsRefresh: true } | null.
 * Token diverifikasi ke Supabase Auth, bukan hanya didekode.
 */
export const getSession = cache(async () => {
  const { accessToken, hasRefresh } = await sessionCandidate();
  if (!accessToken) return hasRefresh ? { needsRefresh: true } : null;

  const { data, error } = await measure("auth.getUser", () => authClient().auth.getUser(accessToken));
  if (error || !data?.user) return hasRefresh ? { needsRefresh: true } : null;
  return { user: data.user, accessToken };
});

export async function getActionSession() {
  const session = await getSession();
  if (session?.user) return session;
  if (!session?.needsRefresh) return null;

  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;

  const { data, error } = await authClient().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data?.session?.user) {
    await clearSession();
    return null;
  }

  await writeSession(data.session);
  return { user: data.session.user, accessToken: data.session.access_token };
}

/** Wajib login. `nextPath` = halaman tujuan setelah refresh/login. */
export async function requireSession(nextPath) {
  const session = await getSession();
  if (session?.user) return session;
  const next = encodeURIComponent(safeNext(nextPath));
  if (session?.needsRefresh) redirect(`/auth/refresh?next=${next}`);
  redirect(`/login?next=${next}`);
}

/** Jalankan pembacaan RLS bersamaan dengan Auth. Pakai hasilnya setelah identitas dikonfirmasi. */
export async function readWithSession(nextPath, read) {
  const candidate = await sessionCandidate();
  const pending = candidate.userId
    ? Promise.resolve()
      .then(() => read(candidate.accessToken, candidate.userId))
      .then((data) => ({ data }), (error) => ({ error }))
    : null;
  const session = await requireSession(nextPath);
  if (!pending || candidate.userId !== session.user.id || candidate.accessToken !== session.accessToken) {
    return { session, data: await read(session.accessToken, session.user.id) };
  }

  const result = await pending;
  if ("error" in result) throw result.error;
  return { session, data: result.data };
}

export { safeNext };
