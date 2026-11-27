"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import Wordmark from "@/components/Wordmark";
import { LANDING_MEDIA } from "@/lib/landing-media.mjs";
import { MotionReveal } from "./LandingMotion";

export default function LandingClosing({ loggedIn }) {
  return (
    <>
      <section id="mulai" aria-labelledby="judul-cta" className="relative overflow-hidden bg-chapter-bg text-chapter-ink">
        <Image
          src={LANDING_MEDIA.closing.src}
          alt={LANDING_MEDIA.closing.alt}
          width={LANDING_MEDIA.closing.width}
          height={LANDING_MEDIA.closing.height}
          sizes="100vw"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-chapter-bg/70" />

        <div className="relative mx-auto max-w-6xl px-gutter py-16 sm:py-24 lg:py-36">
          <MotionReveal direction="left" className="max-w-2xl">
            <h2
              id="judul-cta"
              className="font-display max-w-[14ch] text-display font-bold text-chapter-ink"
            >
              Siap melangkah lebih terarah?
            </h2>
            <p className="mt-5 max-w-[42ch] text-base text-chapter-muted sm:text-lg">
              Buat akun gratis, lengkapi profil singkat, dan biarkan peluang kuliah paling relevan muncul lebih dulu.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={loggedIn ? "/home" : "/register"} className="btn btn-primary min-h-12 px-7 text-base">
                {loggedIn ? "Buka dashboard" : "Buat akun gratis"}
                <ArrowRightIcon width={17} height={17} />
              </Link>
              <Link
                href="/explore?mode=all"
                className="btn min-h-12 bg-chapter-surface px-6 text-base text-chapter-ink hover:opacity-90"
              >
                Jelajahi peluang
              </Link>
            </div>
          </MotionReveal>
        </div>
      </section>

      <footer className="bg-surface text-muted">
        <div className="mx-auto max-w-6xl px-gutter pb-10 pt-16 sm:pt-20">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
            <div className="max-w-sm">
              <Wordmark />
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Informasi peluang dihimpun dari sumber publik. Selalu periksa ulang ketentuan dan tenggat di situs resmi penyelenggara.
              </p>
            </div>

            <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm font-medium text-ink">
              <a href="#peluang" className="transition-colors hover:text-accent">
                Peluang
              </a>
              <a href="#simulasi" className="transition-colors hover:text-accent">
                Simulasi skor
              </a>
              <a href="#keunggulan" className="transition-colors hover:text-accent">
                Cara kerja
              </a>
              <Link href="/explore?mode=all" className="transition-colors hover:text-accent">
                Jelajah
              </Link>
              <Link href={loggedIn ? "/home" : "/login"} className="transition-colors hover:text-accent">
                {loggedIn ? "Dashboard" : "Masuk"}
              </Link>
            </nav>
          </div>

          <MotionReveal direction="up" delay={0.08}>
            <p
              aria-hidden="true"
              className="font-display mt-14 select-none text-[clamp(3.25rem,11vw,9rem)] font-bold leading-[0.86] tracking-[-0.04em] text-ink/10"
            >
              RaihHub
            </p>
          </MotionReveal>
        </div>
      </footer>
    </>
  );
}
