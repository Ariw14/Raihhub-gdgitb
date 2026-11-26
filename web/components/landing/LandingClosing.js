"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import Wordmark from "@/components/Wordmark";
import { ScrollReveal } from "./LandingScroll";

export default function LandingClosing({ loggedIn }) {
  return (
    <>
      <section id="mulai" aria-labelledby="judul-cta">
        <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32">
          <ScrollReveal>
            <div className="surface-specular relative overflow-hidden rounded-outer border border-line bg-raised px-6 py-16 text-center sm:px-14 sm:py-24">
              <div aria-hidden="true" className="landing-hero-glow pointer-events-none absolute inset-0" />
              <div className="relative mx-auto max-w-2xl">
                <h2
                  id="judul-cta"
                  className="font-display text-[clamp(2rem,1.3rem+3vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-brand"
                >
                  Siap melangkah lebih jauh?
                </h2>
                <p className="mx-auto mt-4 max-w-[38ch] text-base text-muted sm:text-lg">
                  Buat akun gratis dan temukan peluang yang memang cocok dengan arah kuliahmu.
                </p>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                  <Link href={loggedIn ? "/home" : "/register"} className="btn btn-primary min-h-12 rounded-full px-7 text-base">
                    {loggedIn ? "Buka dashboard" : "Buat akun gratis"}
                    <ArrowRightIcon width={17} height={17} />
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-gutter py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <Wordmark />
          <p className="max-w-[54ch] text-xs sm:text-sm">
            Informasi peluang dihimpun dari sumber publik. Selalu periksa ulang ketentuan di situs resmi penyelenggara.
          </p>
        </div>
      </footer>
    </>
  );
}
