"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { ScrollParallax } from "./LandingScroll";

const PILLARS = [
  {
    key: "magang",
    label: "Magang",
    caption: "Langkah awal karier",
    barClass: "bg-cat-magang-dot",
    softClass: "bg-cat-magang-soft text-cat-magang",
    heightClass: "h-24 sm:h-32",
  },
  {
    key: "beasiswa",
    label: "Beasiswa",
    caption: "Dukungan studi penuh",
    barClass: "bg-cat-beasiswa-dot",
    softClass: "bg-cat-beasiswa-soft text-cat-beasiswa",
    heightClass: "h-32 sm:h-44",
  },
  {
    key: "lomba",
    label: "Kompetisi",
    caption: "Ruang pembuktian diri",
    barClass: "bg-cat-lomba-dot",
    softClass: "bg-cat-lomba-soft text-cat-lomba",
    heightClass: "h-40 sm:h-56",
  },
];

export default function LandingHero({ loggedIn }) {
  const [hovered, setHovered] = useState("lomba");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 px-gutter pt-3">
        <div
          className={`mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-full border px-4 transition-colors duration-200 sm:px-5 ${
            scrolled
              ? "border-line bg-raised/85 backdrop-blur-md"
              : "border-transparent bg-transparent"
          }`}
        >
          <Wordmark current />
          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
            <a href="#peluang" className="transition-colors hover:text-ink">
              Peluang
            </a>
            <a href="#keunggulan" className="transition-colors hover:text-ink">
              Keunggulan
            </a>
            <a href="#mulai" className="transition-colors hover:text-ink">
              Mulai
            </a>
          </nav>
          <div className="flex items-center gap-1.5">
            <Link href={loggedIn ? "/home" : "/login"} className="btn btn-quiet rounded-full px-3.5 text-ink">
              {loggedIn ? "Dashboard" : "Masuk"}
            </Link>
            {!loggedIn && (
              <Link href="/register" className="btn btn-primary hidden rounded-full px-4 sm:inline-flex">
                Mulai gratis
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section aria-labelledby="judul-utama" className="relative">
        <div className="relative mx-auto max-w-6xl px-gutter pb-20 pt-16 sm:pb-28 sm:pt-24 lg:pb-36 lg:pt-28">
          <div className="mx-auto max-w-4xl text-center">
            <h1
              id="judul-utama"
              className="font-display landing-rise mx-auto max-w-[16ch] text-[clamp(2.5rem,1.4rem+4.4vw,4.75rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-brand"
            >
              Satu pintu untuk setiap peluang kuliah.
            </h1>

            <p className="landing-rise-support mx-auto mt-6 max-w-[44ch] text-base text-muted sm:text-xl">
              Beasiswa, magang, dan kompetisi terbaik—disusun khusus mengikuti arah langkahmu.
            </p>

            <div className="landing-rise-support mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href={loggedIn ? "/home" : "/register"} className="btn btn-primary min-h-12 rounded-full px-7 text-base">
                {loggedIn ? "Buka dashboard" : "Mulai gratis"}
                <ArrowRightIcon width={17} height={17} />
              </Link>
              <Link href="/explore?mode=all" className="btn btn-secondary min-h-12 rounded-full bg-raised px-7 text-base">
                Jelajahi peluang
              </Link>
            </div>
          </div>

          <ScrollParallax speed={-22} className="landing-rise-stage mx-auto mt-16 max-w-4xl sm:mt-20">
            <div className="border-beam-shell">
              <div className="surface-specular relative overflow-hidden rounded-outer bg-raised px-6 pb-8 pt-10 sm:px-12 sm:pb-12 sm:pt-14">
                <div aria-hidden="true" className="landing-hero-glow pointer-events-none absolute inset-0 opacity-70" />
                <div className="relative grid grid-cols-3 items-end gap-4 sm:gap-8">
                  {PILLARS.map((item) => {
                    const active = hovered === item.key;
                    return (
                      <Link
                        key={item.key}
                        href={`/explore?mode=all&category=${item.key}`}
                        onMouseEnter={() => setHovered(item.key)}
                        onFocus={() => setHovered(item.key)}
                        className="group flex flex-col items-stretch text-left"
                      >
                        <div className="mb-3 flex flex-col gap-1 sm:mb-4">
                          <span
                            className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold transition-transform duration-300 ${item.softClass} ${
                              active ? "-translate-y-0.5" : ""
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="hidden text-xs text-muted sm:block">{item.caption}</span>
                        </div>
                        <div
                          className={`relative w-full overflow-hidden rounded-t-outer border border-b-0 border-line bg-surface transition-transform duration-300 ${item.heightClass} ${
                            active ? "-translate-y-1.5 border-accent/60" : "group-hover:-translate-y-1"
                          }`}
                        >
                          <div
                            className={`absolute inset-x-0 top-0 h-1.5 transition-opacity duration-300 ${item.barClass} ${
                              active ? "opacity-100" : "opacity-55"
                            }`}
                          />
                          <div className="flex h-full items-end justify-between p-3 sm:p-5">
                            <span className="font-display text-sm font-semibold text-ink sm:text-lg">
                              {item.label}
                            </span>
                            <ArrowRightIcon
                              width={16}
                              height={16}
                              className={`shrink-0 transition-transform duration-300 ${
                                active ? "translate-x-0.5 text-accent" : "text-muted"
                              }`}
                            />
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </ScrollParallax>
        </div>
      </section>
    </>
  );
}
