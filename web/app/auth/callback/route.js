import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createAdminHandoffUrl, isAdmin } from "@/lib/admin-handoff";
import { OAUTH_NEXT_COOKIE, PKCE_COOKIE, pkceClient } from "@/lib/oauth";
import { safeNext, writeSession } from "@/lib/session";

const noStore = (location) =>
  new NextResponse(null, { status: 307, headers: { Location: location, "Cache-Control": "private, no-store" } });

export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const store = await cookies();
  const next = safeNext(store.get(OAUTH_NEXT_COOKIE)?.value);
  store.delete({ name: OAUTH_NEXT_COOKIE, path: "/auth" });

  if (!code) return noStore(`/login?oauth=${params.get("error") ? "batal" : "gagal"}`);

  const { data, error } = await pkceClient(store).auth.exchangeCodeForSession(code);
  store.delete({ name: PKCE_COOKIE, path: "/auth" });
  if (error || !data?.session) {
    console.error("[OAuth] Tukar kode:", error?.message);
    return noStore("/login?oauth=gagal");
  }

  // Login Google = perangkat pribadi; ikut "tetap masuk 30 hari".
  await writeSession(data.session, { remember: true });
  if (await isAdmin(data.user.id).catch(() => false)) return noStore(await createAdminHandoffUrl(data.user.id));
  // User baru belum punya profil → requireProfile mengarahkan ke /onboarding.
  return noStore(next);
}
