import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OAUTH_NEXT_COOKIE, pkceClient, publicOrigin } from "@/lib/oauth";
import { safeNext } from "@/lib/session";

export async function GET(request) {
  if (process.env.GOOGLE_AUTH_ENABLED !== "true") return NextResponse.redirect(new URL("/login", request.url));
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const redirectTo = `${publicOrigin(request)}/auth/callback`;
  const store = await cookies();
  store.set(OAUTH_NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/auth",
    maxAge: 600,
  });
  const { data, error } = await pkceClient(store).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  if (error || !data?.url) {
    console.error("[OAuth] Google:", error?.message);
    return NextResponse.redirect(new URL("/login?oauth=gagal", request.url));
  }
  return NextResponse.redirect(data.url);
}
