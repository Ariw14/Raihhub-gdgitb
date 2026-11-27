import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { getSession, safeNext } from "@/lib/session";
import { createAdminHandoffUrl, isAdmin } from "@/lib/admin-handoff";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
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
      <AuthForm mode="login" next={typeof next === "string" ? next : ""} />
    </AuthLayout>
  );
}
