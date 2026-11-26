import { Bricolage_Grotesque } from "next/font/google";
import LandingClosing from "@/components/landing/LandingClosing";
import LandingHero from "@/components/landing/LandingHero";
import LandingShowcase from "@/components/landing/LandingShowcase";
import { getSession } from "@/lib/session";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

export default async function LandingPage() {
  const session = await getSession();
  const loggedIn = Boolean(session?.user || session?.needsRefresh);

  return (
    <div className={`${bricolage.variable} relative min-h-dvh overflow-x-clip bg-page text-ink`}>
      <div aria-hidden="true" className="landing-hero-glow landing-fade pointer-events-none absolute inset-x-0 top-0 h-[38rem]" />
      <LandingHero loggedIn={loggedIn} />
      <main>
        <LandingShowcase />
        <LandingClosing loggedIn={loggedIn} />
      </main>
    </div>
  );
}
