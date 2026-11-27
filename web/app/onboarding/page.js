import { redirect } from "next/navigation";
import ProfileForm from "@/components/ProfileForm";
import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { getProfile } from "@/lib/data";
import { readWithSession } from "@/lib/session";
import { redirectAdminAway } from "@/lib/admin-handoff";

export const metadata = { title: "Personalisasi profil" };

export default async function OnboardingPage() {
  const { session, data: profile } = await readWithSession("/onboarding", getProfile);
  await redirectAdminAway(profile);
  if (profile?.onboarded_at) redirect("/home");

  const initial = profile || { full_name: session.user.user_metadata?.full_name || "" };

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-gutter">
          <Wordmark />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-gutter py-8 sm:py-12">
        <h1 className="text-title font-semibold">Kenalan dulu, biar rekomendasinya pas</h1>
        <p className="mb-8 mt-2 max-w-[60ch] text-muted">
          Prodi, semester, minat, keahlian, dan pengalaman dipakai untuk mengurutkan peluang. Data yang belum diisi tidak
          dihitung nol, dan profil bisa diubah kapan saja.
        </p>
        <div className="rounded-outer border border-line bg-raised p-5 sm:p-8">
          <ProfileForm initial={initial} mode="onboarding" hasCv={Boolean(profile?.cv_path)} />
        </div>
      </main>
    </div>
  );
}
