import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { getSession, safeNext } from "@/lib/session";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  const target = safeNext(next);
  const session = await getSession();
  if (session?.user) redirect(target);
  if (session?.needsRefresh) redirect(`/auth/refresh?next=${encodeURIComponent(target)}`);

  return (
    <AuthLayout
      title="Masuk"
      subtitle="Lanjutkan ke rekomendasi peluang kamu."
      intro={
        <>
          <p className="max-w-lg text-balance text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
            Beasiswa, magang, dan kompetisi yang sesuai dengan profil kuliahmu.
          </p>
          <p className="mt-4 max-w-md text-sm text-muted sm:text-base">
            Temukan peluang berdasarkan prodi, semester, dan minatmu. Cek tenggat dan buka tautan resmi penyelenggara saat siap mendaftar.
          </p>
        </>
      }
    >
      <AuthForm mode="login" next={typeof next === "string" ? next : ""} />
    </AuthLayout>
  );
}
