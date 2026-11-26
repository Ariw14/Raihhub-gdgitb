import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authClient } from "@/lib/supabase";
import { REFRESH_COOKIE, clearSession, safeNext, writeSession } from "@/lib/session";

function redirectTo(location) {
  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(request) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    const { data, error } = await authClient().auth.refreshSession({ refresh_token: refreshToken });
    if (!error && data?.session) {
      await writeSession(data.session);
      return redirectTo(next);
    }
  }

  await clearSession();
  return redirectTo(`/login?next=${encodeURIComponent(next)}`);
}
