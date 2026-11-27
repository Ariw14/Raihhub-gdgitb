import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { getSession, safeNext } from "@/lib/session";

export const metadata = { title: "Daftar" };

export default async function RegisterPage({ searchParams }) {
  const { next } = await searchParams;
  const target = safeNext(next);
  const session = await getSession();
  if (session?.user) redirect(target);
  if (session?.needsRefresh) redirect(`/auth/refresh?next=${encodeURIComponent(target)}`);

  return (
    <AuthLayout title="Buat akun" subtitle="Setelah daftar, isi profil singkat agar rekomendasi langsung muncul." withIntro>
      <AuthForm mode="register" next={typeof next === "string" ? next : ""} google={process.env.GOOGLE_AUTH_ENABLED === "true"} />
    </AuthLayout>
  );
}
