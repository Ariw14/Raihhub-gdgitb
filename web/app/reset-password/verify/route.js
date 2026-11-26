import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RESET_PATH, recoveryCookieName } from "@/lib/recovery";
import { authClient } from "@/lib/supabase";

export async function GET(request) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  if (!tokenHash) redirect(RESET_PATH);

  const { data, error } = await authClient().auth.verifyOtp({
    token_hash: tokenHash,
    type: "recovery",
  });
  if (error || !data?.session) redirect(RESET_PATH);

  const { access_token, refresh_token, expires_in } = data.session;
  const flow = randomUUID();
  const store = await cookies();
  store.set(recoveryCookieName(flow), JSON.stringify({ access_token, refresh_token }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: RESET_PATH,
    maxAge: Math.min(expires_in, 600),
  });

  redirect(`${RESET_PATH}?flow=${flow}`);
}
