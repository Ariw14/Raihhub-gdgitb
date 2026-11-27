import LandingClosing from "@/components/landing/LandingClosing";
import LandingHero from "@/components/landing/LandingHero";
import LandingManifesto from "@/components/landing/LandingManifesto";
import { LandingMotionProvider } from "@/components/landing/LandingMotion";
import LandingPillars from "@/components/landing/LandingPillars";
import LandingProductBento from "@/components/landing/LandingProductBento";
import LandingSimulatorSection from "@/components/landing/LandingSimulatorSection";
import { getSession } from "@/lib/session";

export default async function LandingPage() {
  const session = await getSession();
  const loggedIn = Boolean(session?.user || session?.needsRefresh);

  return (
    <LandingMotionProvider>
      <div className="relative min-h-dvh overflow-x-clip bg-page text-ink">
        <LandingHero loggedIn={loggedIn} />
        <main>
          <LandingManifesto />
          <LandingSimulatorSection />
          <LandingPillars />
          <LandingProductBento />
          <LandingClosing loggedIn={loggedIn} />
        </main>
      </div>
    </LandingMotionProvider>
  );
}
