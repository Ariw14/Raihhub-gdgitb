"use client";

import { MotionReveal } from "./LandingMotion";
import LandingVideoShowcase from "./LandingVideoShowcase";

export default function LandingSimulatorSection() {
  return (
    <section id="simulasi" aria-labelledby="judul-simulasi" className="landing-stage-tint">
      <div className="mx-auto max-w-6xl px-gutter py-16 sm:py-24 lg:py-32">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
          <MotionReveal direction="left" className="lg:col-span-7">
            <h2
              id="judul-simulasi"
              className="font-display max-w-[16ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink"
            >
              Lihat RaihHub beraksi.
            </h2>
          </MotionReveal>
          <MotionReveal direction="right" delay={0.08} className="lg:col-span-5">
            <p className="max-w-[38ch] text-base text-muted">
              Dari buat akun hingga rekomendasi peluang paling relevan, semua berjalan dalam satu alur ringkas.
            </p>
          </MotionReveal>
        </div>

        <MotionReveal direction="shutter" delay={0.12} className="mt-10">
          <LandingVideoShowcase />
        </MotionReveal>
      </div>
    </section>
  );
}
