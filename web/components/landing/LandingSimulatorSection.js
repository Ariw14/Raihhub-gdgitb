"use client";

import LandingScoreSimulator from "@/components/LandingScoreSimulator";
import { MotionReveal } from "./LandingMotion";

export default function LandingSimulatorSection() {
  return (
    <section id="simulasi" aria-labelledby="judul-simulasi" className="bg-surface">
      <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <MotionReveal className="lg:col-span-7">
            <h2
              id="judul-simulasi"
              className="font-display max-w-[18ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink"
            >
              Uji mesin skor lima faktor secara langsung.
            </h2>
          </MotionReveal>
          <MotionReveal delay={0.08} className="lg:col-span-5">
            <p className="max-w-[44ch] text-base text-muted">
              Pilih kombinasi prodi, semester, minat, keahlian, dan kategori di bawah untuk melihat bagaimana urutan serta bobot relevansi berubah seketika.
            </p>
          </MotionReveal>
        </div>

        <div data-ui="score-simulator" className="mt-12 rounded-outer bg-page p-5 sm:p-8">
          <LandingScoreSimulator />
        </div>
      </div>
    </section>
  );
}

