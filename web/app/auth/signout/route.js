import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession } from "@/lib/session";
import { authClient } from "@/lib/supabase";

export async function GET() {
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
  return new NextResponse(null, { status: 307, headers: { Location: "/login?keluar=1", "Cache-Control": "private, no-store" } });
}
