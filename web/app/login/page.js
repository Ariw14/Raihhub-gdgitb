import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { getSession, safeNext } from "@/lib/session";
import { createAdminHandoffUrl, isAdmin } from "@/lib/admin-handoff";

export const metadata = { title: "Masuk" };

const GOOGLE_ENABLED = process.env.GOOGLE_AUTH_ENABLED === "true";

const OAUTH_MESSAGES = {
  gagal: "Masuk dengan Google gagal. Coba lagi atau gunakan email dan kata sandi.",
  batal: "Masuk dengan Google dibatalkan.",
};

export default async function LoginPage({ searchParams }) {
  const { next, oauth, keluar } = await searchParams;
  const oauthMessage = OAUTH_MESSAGES[oauth];
  const target = safeNext(next);
  const session = await getSession();
  if (session?.user) {
    if (await isAdmin(session.user.id).catch(() => false)) {
      redirect(await createAdminHandoffUrl(session.user.id));
    }
    redirect(target);
  }
  if (session?.needsRefresh) redirect(`/auth/refresh?next=${encodeURIComponent(target)}`);

  return (
    <AuthLayout title="Masuk" subtitle="Lanjutkan ke rekomendasi peluang kamu." withIntro>
      {keluar && !oauthMessage && (
        <p role="status" className="mb-4 rounded-inner bg-ok-soft px-3 py-2 text-sm text-ok">Kamu sudah keluar.</p>
      )}
      {oauthMessage && (
        <p role="alert" className="mb-4 rounded-inner bg-err-soft px-3 py-2 text-sm text-err">
          {oauthMessage}
        </p>
      )}
      <AuthForm mode="login" next={typeof next === "string" ? next : ""} google={GOOGLE_ENABLED} />
    </AuthLayout>
  );
}
