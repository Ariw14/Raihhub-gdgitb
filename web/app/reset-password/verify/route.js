import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { RESET_PATH, recoveryCookieName } from "@/lib/recovery";
import { authClient } from "@/lib/supabase";

const RECOVERY_PREFIX = "rh_recovery_";

function seeOther(location) {
  return new NextResponse(null, {
    status: 303,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(request) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const target = tokenHash ? `${RESET_PATH}?token_hash=${encodeURIComponent(tokenHash)}` : RESET_PATH;
  return seeOther(target);
}

export async function POST(request) {
  const formData = await request.formData().catch(() => null);
  const tokenHash = typeof formData?.get("token_hash") === "string" ? formData.get("token_hash").trim() : "";
  if (!tokenHash) return seeOther(RESET_PATH);

  const { data, error } = await authClient().auth.verifyOtp({
    token_hash: tokenHash,
    type: "recovery",
  });
  if (error || !data?.session) return seeOther(RESET_PATH);

  const { access_token, refresh_token, expires_in } = data.session;
  const flow = randomUUID();
  const response = seeOther(`${RESET_PATH}?flow=${flow}`);

  const existingCookies = await cookies();
  for (const c of existingCookies.getAll()) {
    if (c.name.startsWith(RECOVERY_PREFIX)) {
      response.cookies.delete({ name: c.name, path: RESET_PATH });
    }
  }

  response.cookies.set(recoveryCookieName(flow), JSON.stringify({ access_token, refresh_token }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: RESET_PATH,
    maxAge: Math.min(expires_in || 600, 600),
  });

  return response;
}
