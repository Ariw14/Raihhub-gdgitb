"use client";

import { DOMAIN_LABELS } from "@/lib/constants.mjs";
import { MotionReveal } from "./LandingMotion";

const DOMAINS = Object.values(DOMAIN_LABELS);

export default function LandingManifesto() {
  return (
    <section aria-labelledby="judul-manifesto" className="landing-chapter-glow text-chapter-ink">
      <div className="mx-auto max-w-6xl px-gutter py-16 sm:py-24 lg:py-32">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <MotionReveal direction="left" className="lg:col-span-7">
            <h2
              id="judul-manifesto"
              className="font-display max-w-[16ch] text-[clamp(2rem,1.25rem+2.8vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.032em] text-chapter-ink"
            >
              Berhenti menyaring peluang dari puluhan grup.
            </h2>
          </MotionReveal>
          <MotionReveal direction="right" delay={0.1} className="lg:col-span-5">
            <p className="max-w-[42ch] text-base leading-relaxed text-chapter-muted sm:text-lg">
              Kenali profilmu sekali. RaihHub membaca jurusan, semester, minat, dan keahlianmu, lalu menempatkan peluang paling relevan di urutan teratas.
            </p>
          </MotionReveal>
        </div>

        <MotionReveal
          direction="up"
          delay={0.16}
          className="mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] sm:mt-16"
        >
          <div aria-label="Cakupan tiga belas bidang akademik">
            <div className="landing-marquee-track">
              {[0, 1].map((dup) => (
                <ul
                  key={dup}
                  aria-hidden={dup === 1 || undefined}
                  className="flex shrink-0 items-center gap-3"
                >
                  {DOMAINS.map((label) => (
                    <li
                      key={`${dup}-${label}`}
                      className="rounded-full border border-white/10 bg-chapter-surface px-4 py-2 text-sm font-medium whitespace-nowrap text-chapter-ink"
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}

