import Link from "next/link";
import { redirect } from "next/navigation";
import ProfileForm from "@/components/ProfileForm";
import ThemeToggle from "@/components/ThemeToggle";
import { getProfile } from "@/lib/data";
import { readWithSession } from "@/lib/session";

export const metadata = { title: "Personalisasi profil" };

export default async function OnboardingPage() {
  const { session, data: profile } = await readWithSession("/onboarding", getProfile);
  if (profile?.onboarded_at) redirect("/home");

  const initial = profile || { full_name: session.user.user_metadata?.full_name || "" };

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Raih<span className="text-accent">Hub</span>
        </Link>
        <ThemeToggle />
      </header>
      <ProfileForm initial={initial} mode="onboarding" hasCv={Boolean(profile?.cv_path)} />
    </div>
  );
}
