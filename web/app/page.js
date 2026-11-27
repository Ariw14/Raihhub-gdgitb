import LandingClosing from "@/components/landing/LandingClosing";
import LandingHero from "@/components/landing/LandingHero";
import LandingManifesto from "@/components/landing/LandingManifesto";
import { LandingMotionProvider } from "@/components/landing/LandingMotion";
import LandingPillars from "@/components/landing/LandingPillars";
import LandingProductBento from "@/components/landing/LandingProductBento";
import LandingSimulatorSection from "@/components/landing/LandingSimulatorSection";
import { isAdmin } from "@/lib/admin-handoff";
import { getSession } from "@/lib/session";

export default async function LandingPage() {
  const session = await getSession();
  const loggedIn = Boolean(session?.user || session?.needsRefresh);
  const admin = session?.user ? await isAdmin(session.user.id).catch(() => false) : false;

  return (
    <LandingMotionProvider>
      <div className="relative min-h-dvh overflow-x-clip bg-page text-ink">
        <LandingHero loggedIn={loggedIn} isAdmin={admin} />
        <main>
          <LandingManifesto />
          <LandingSimulatorSection />
          <LandingPillars />
          <LandingProductBento />
          <LandingClosing loggedIn={loggedIn} isAdmin={admin} />
        </main>
      </div>
    </LandingMotionProvider>
  );
}
