"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon } from "@/components/Icons";
import Wordmark from "@/components/Wordmark";
import { LANDING_MEDIA } from "@/lib/landing-media.mjs";
import { MotionReveal } from "./LandingMotion";

const PRODUCT_LINKS = [
  { href: "#simulasi", label: "Simulasi" },
  { href: "#peluang", label: "Peluang" },
  { href: "#keunggulan", label: "Cara kerja" },
];

const CATEGORY_LINKS = [
  { href: "/explore?mode=all&category=magang", label: "Magang" },
  { href: "/explore?mode=all&category=beasiswa", label: "Beasiswa" },
  { href: "/explore?mode=all&category=lomba", label: "Kompetisi" },
  { href: "/explore?mode=all", label: "Semua peluang" },
];

export default function LandingClosing({ loggedIn, isAdmin = false }) {
  const primaryHref = isAdmin ? "/login" : loggedIn ? "/home" : "/register";
  const accountLinks = isAdmin
    ? [
        { href: "/login", label: "Panel Admin" },
        { href: "/auth/signout", label: "Keluar", externalNav: true },
      ]
    : loggedIn
      ? [
          { href: "/home", label: "Dashboard" },
          { href: "/saved", label: "Tersimpan" },
          { href: "/profile", label: "Profil" },
        ]
      : [
          { href: "/register", label: "Daftar gratis" },
          { href: "/login", label: "Masuk" },
          { href: "/login/forgot-password", label: "Lupa kata sandi" },
        ];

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
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-chapter-bg/92 via-chapter-bg/76 to-chapter-bg/55"
        />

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
              <Link href={primaryHref} className="btn btn-primary min-h-12 px-7 text-base">
                {isAdmin ? "Buka Panel Admin" : loggedIn ? "Buka dashboard" : "Buat akun gratis"}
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

      <footer className="landing-footer-dark border-t border-white/10 text-chapter-muted">
        <div className="mx-auto max-w-6xl px-gutter pb-8 pt-16 sm:pb-10 sm:pt-20">
          <div className="grid gap-10 border-b border-white/10 pb-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <Wordmark inverted />
              <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-chapter-ink">
                Kurasi beasiswa, magang, dan kompetisi nasional yang terurut otomatis sesuai profil kuliahmu.
              </p>
              <p className="mt-2 max-w-[40ch] text-xs leading-relaxed text-chapter-muted">
                Informasi peluang dihimpun dari sumber publik. Selalu periksa ulang ketentuan dan tenggat di situs resmi penyelenggara.
              </p>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7"
            >
              <div>
                <h2 className="text-xs font-semibold tracking-[0.12em] uppercase text-chapter-ink">Produk</h2>
                <ul className="mt-3.5 grid gap-2.5 text-sm">
                  {PRODUCT_LINKS.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} className="transition-colors hover:text-chapter-ink">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-semibold tracking-[0.12em] uppercase text-chapter-ink">Kategori</h2>
                <ul className="mt-3.5 grid gap-2.5 text-sm">
                  {CATEGORY_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="transition-colors hover:text-chapter-ink">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-semibold tracking-[0.12em] uppercase text-chapter-ink">Akun</h2>
                <ul className="mt-3.5 grid gap-2.5 text-sm">
                  {accountLinks.map((item) => (
                    <li key={item.href}>
                      {item.externalNav ? (
                        <a href={item.href} className="transition-colors hover:text-chapter-ink">
                          {item.label}
                        </a>
                      ) : (
                        <Link href={item.href} className="transition-colors hover:text-chapter-ink">
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          </div>

          <div className="flex flex-col gap-3 pt-6 text-xs text-chapter-muted sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 RaihHub · Fokus peluang kuliah nasional.</p>
            <a href="#judul-utama" className="self-start font-medium text-chapter-ink transition-colors hover:text-[#a5b4fc] sm:self-auto">
              Kembali ke atas ↑
            </a>
          </div>

          <div className="mt-10 overflow-hidden sm:mt-14">
            <MotionReveal direction="up" delay={0.06}>
              <p
                aria-hidden="true"
                className="footer-wordmark-fade font-display select-none text-[clamp(3.75rem,14.5vw,10.5rem)] font-bold leading-[0.84] tracking-[-0.045em] text-chapter-ink/12"
              >
                RaihHub
              </p>
            </MotionReveal>
          </div>
        </div>
      </footer>
    </>
  );
}
