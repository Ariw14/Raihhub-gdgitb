"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { ArrowRightIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { LANDING_MEDIA } from "@/lib/landing-media.mjs";
import { EASE_OUT } from "./LandingMotion";

const NAV_LINKS = [
  { href: "#simulasi", label: "Simulasi" },
  { href: "#peluang", label: "Peluang" },
  { href: "#keunggulan", label: "Cara kerja" },
];

function MenuIcon({ open }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      {open ? (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      ) : (
        <>
          <path d="M4 8h16" />
          <path d="M4 16h16" />
        </>
      )}
    </svg>
  );
}

export default function LandingHero({ loggedIn, isAdmin = false }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroInView, setHeroInView] = useState(true);
  const heroRef = useRef(null);
  const primaryHref = isAdmin ? "/login" : loggedIn ? "/home" : "/register";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const node = heroRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => setHeroInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 ${
          scrolled || menuOpen ? "bg-raised" : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-gutter">
          <Wordmark current />

          <nav aria-label="Navigasi utama" className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="transition-colors hover:text-ink">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {!loggedIn && (
              <Link
                href="/login"
                className="btn btn-quiet hidden px-3.5 text-ink md:inline-flex"
              >
                Masuk
              </Link>
            )}
            <Link
              href={primaryHref}
              className="btn btn-primary min-h-9 px-3.5 text-xs sm:min-h-tap sm:px-4 sm:text-sm"
            >
              {isAdmin ? "Panel Admin" : loggedIn ? "Dashboard" : "Mulai gratis"}
            </Link>
            <ThemeToggle />
            <button
              type="button"
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="btn btn-quiet btn-icon text-ink md:hidden"
            >
              <MenuIcon open={menuOpen} />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <m.nav
              aria-label="Navigasi mobile"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="border-t border-line bg-raised px-gutter pb-5 pt-3 md:hidden"
            >
              <div className="grid gap-1">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-inner px-3 text-base font-medium text-ink transition-colors hover:bg-surface"
                  >
                    {item.label}
                  </a>
                ))}
                <Link
                  href="/explore?mode=all"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-inner px-3 text-base font-medium text-ink transition-colors hover:bg-surface"
                >
                  Jelajahi peluang
                </Link>
                {!loggedIn && (
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-inner px-3 text-base font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    Masuk ke akun
                  </Link>
                )}
              </div>
            </m.nav>
          )}
        </AnimatePresence>
      </header>

      <section ref={heroRef} aria-labelledby="judul-utama" className="hero-stage-mask relative">
        <div
          aria-hidden="true"
          className={`hero-aura-stage pointer-events-none inset-0 z-0 overflow-hidden ${
            heroInView ? "" : "is-offscreen"
          }`}
        >
          <div className="hero-soft-aura absolute inset-0" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-gutter pb-16 pt-8 sm:pb-24 sm:pt-14 lg:pb-28 lg:pt-20">
          <div className="grid items-center gap-9 sm:gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h1
                id="judul-utama"
                className="font-display max-w-[13ch] text-[2.45rem] font-bold leading-[1.02] tracking-[-0.036em] text-brand sm:text-display"
              >
                <span className="block overflow-hidden pb-1">
                  <m.span
                    className="block"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{ duration: 0.9, ease: EASE_OUT }}
                  >
                    Raih peluang kuliah
                  </m.span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <m.span
                    className="block"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{ duration: 0.9, delay: 0.14, ease: EASE_OUT }}
                  >
                    yang paling pas.
                  </m.span>
                </span>
              </h1>

              <m.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.26, ease: EASE_OUT }}
                className="mt-4 max-w-[38ch] text-[0.9375rem] leading-relaxed text-muted sm:mt-6 sm:text-lg"
              >
                Beasiswa, magang, dan kompetisi, terkurasi otomatis sesuai jurusan, minat, dan arah kuliahmu.
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.38, ease: EASE_OUT }}
                className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3"
              >
                <Link href={primaryHref} className="btn btn-primary min-h-12 px-4 text-sm sm:px-6 sm:text-base">
                  {isAdmin ? "Buka Panel Admin" : loggedIn ? "Buka dashboard" : "Mulai gratis"}
                  <ArrowRightIcon width={16} height={16} />
                </Link>
                <Link href="/explore?mode=all" className="btn btn-secondary min-h-12 bg-raised px-4 text-sm sm:px-6 sm:text-base">
                  Jelajahi peluang
                </Link>
              </m.div>
            </div>

            <div className="lg:col-span-5">
              <m.div
                initial={{ opacity: 0, y: 20, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.95, delay: 0.16, ease: EASE_OUT }}
                className="rounded-outer bg-surface/80 p-1.5 sm:p-2"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-inner bg-surface sm:aspect-[4/3.4] lg:aspect-[4/4.5]">
                  <Image
                    src={LANDING_MEDIA.hero.src}
                    alt={LANDING_MEDIA.hero.alt}
                    width={LANDING_MEDIA.hero.width}
                    height={LANDING_MEDIA.hero.height}
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="h-full w-full object-cover object-[46%_28%]"
                  />
                </div>
              </m.div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
