import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { getSession, safeNext } from "@/lib/session";
import { authClient } from "@/lib/supabase";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  const target = safeNext(next);
  const session = await getSession();
  if (session?.user) {
    const { data: profile } = await authClient()
      .from("profiles")
      .select("role")
      .eq("id", session.user.id)
      .maybeSingle()
      .catch(() => ({ data: null }));

    if (profile?.role === "admin") {
      const scraperUrl = (process.env.SCRAPER_ADMIN_URL || process.env.SCRAPER_URL || "https://raihhubscraper.vercel.app").replace(/\/+$/, "");
      redirect(`${scraperUrl}/admin/auth/callback?token=${encodeURIComponent(session.accessToken)}`);
    }
    redirect(target);
  }
  if (session?.needsRefresh) redirect(`/auth/refresh?next=${encodeURIComponent(target)}`);

  return (
    <AuthLayout title="Masuk" subtitle="Lanjutkan ke rekomendasi peluang kamu." withIntro>
      <AuthForm mode="login" next={typeof next === "string" ? next : ""} />
    </AuthLayout>
  );
}
