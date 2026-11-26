"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m, useScroll, useTransform } from "motion/react";
import CategoryBadge from "@/components/CategoryBadge";
import { ArrowRightIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { LANDING_MEDIA } from "@/lib/landing-media.mjs";
import { EASE_OUT, EASE_SHUTTER, SPRING_SNAPPY } from "./LandingMotion";

const HERO_PILLARS = [
  {
    key: "magang",
    label: "Magang",
    headline: "Pengalaman industri selaras jurusan",
    chips: ["Remote", "Hybrid", "Berbayar"],
    media: LANDING_MEDIA.hero,
    objectPosition: "object-[46%_28%]",
    dotClass: "bg-cat-magang-dot",
  },
  {
    key: "beasiswa",
    label: "Beasiswa",
    headline: "Dukungan studi penuh dan sebagian",
    chips: ["S1–S3", "Pendanaan penuh", "Nasional"],
    media: LANDING_MEDIA.beasiswa,
    objectPosition: "object-[50%_22%]",
    dotClass: "bg-cat-beasiswa-dot",
  },
  {
    key: "lomba",
    label: "Kompetisi",
    headline: "Ajang karya dan prestasi nasional",
    chips: ["Online", "Hybrid", "Berhadiah"],
    media: LANDING_MEDIA.lomba,
    objectPosition: "object-[50%_24%]",
    dotClass: "bg-cat-lomba-dot",
  },
];

export default function LandingHero({ loggedIn }) {
  const [activeKey, setActiveKey] = useState("magang");
  const [scrolled, setScrolled] = useState(false);
  const stageRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, 24]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const active = HERO_PILLARS.find((item) => item.key === activeKey) ?? HERO_PILLARS[0];

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 ${scrolled ? "bg-raised" : "bg-transparent"
          }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-gutter">
          <Wordmark current />
          <nav aria-label="Navigasi utama" className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            <a href="#peluang" className="transition-colors hover:text-ink">
              Peluang
            </a>
            <a href="#simulasi" className="transition-colors hover:text-ink">
              Simulasi
            </a>
            <a href="#keunggulan" className="transition-colors hover:text-ink">
              Cara kerja
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href={loggedIn ? "/home" : "/login"} className="btn btn-quiet px-3.5 text-ink">
              {loggedIn ? "Dashboard" : "Masuk"}
            </Link>
            {!loggedIn && (
              <Link href="/register" className="btn btn-primary hidden px-4 sm:inline-flex">
                Mulai gratis
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section ref={stageRef} aria-labelledby="judul-utama" className="relative">
        <div className="mx-auto max-w-6xl px-gutter pb-20 pt-10 sm:pb-28 sm:pt-16 lg:pb-32 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <h1
                id="judul-utama"
                className="font-display max-w-[14ch] text-display font-bold text-brand"
              >
                <span className="block overflow-hidden pb-1">
                  <m.span
                    className="block"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{ duration: 0.56, ease: EASE_OUT }}
                  >
                    Raih peluang kuliah
                  </m.span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <m.span
                    className="block"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{ duration: 0.56, delay: 0.08, ease: EASE_OUT }}
                  >
                    yang paling pas.
                  </m.span>
                </span>
              </h1>

              <m.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.14, ease: EASE_OUT }}
                className="mt-6 max-w-[40ch] text-base text-muted sm:text-lg"
              >
                Beasiswa, magang, dan kompetisi, terkurasi otomatis sesuai arah kuliahmu.
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.44, delay: 0.2, ease: EASE_OUT }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link href={loggedIn ? "/home" : "/register"} className="btn btn-primary min-h-12 px-6 text-base">
                  {loggedIn ? "Buka dashboard" : "Mulai gratis"}
                  <ArrowRightIcon width={17} height={17} />
                </Link>
                <Link href="/explore?mode=all" className="btn btn-secondary min-h-12 bg-raised px-6 text-base">
                  Jelajahi peluang
                </Link>
              </m.div>

              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.44, delay: 0.26, ease: EASE_OUT }}
                className="mt-10"
              >
                <div
                  role="tablist"
                  aria-label="Pilih jalur peluang"
                  className="inline-flex flex-wrap gap-1 rounded-outer bg-surface p-1.5"
                >
                  {HERO_PILLARS.map((item) => {
                    const selected = item.key === active.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveKey(item.key)}
                        className={`relative inline-flex min-h-tap items-center gap-2 rounded-inner px-4 text-sm font-semibold transition-colors ${
                          selected ? "text-ink" : "text-muted hover:text-ink"
                        }`}
                      >
                        {selected && (
                          <m.span
                            layoutId="hero-pillar-active"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-inner bg-raised"
                          />
                        )}
                        <span className={`relative z-10 h-2 w-2 rounded-full ${item.dotClass}`} aria-hidden="true" />
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </m.div>
            </div>

            <div className="lg:col-span-5">
              <m.div
                initial={{ clipPath: "inset(0 0 100% 0)", opacity: 0.4 }}
                animate={{ clipPath: "inset(0 0 0% 0)", opacity: 1 }}
                transition={{ duration: 0.85, delay: 0.1, ease: EASE_SHUTTER }}
                className="relative"
              >
                <div className="relative aspect-[4/4.4] w-full overflow-hidden rounded-outer bg-surface sm:aspect-[4/3.6] lg:aspect-[4/4.7]">
                  <m.div style={{ y: imageY }} className="absolute -inset-y-4 inset-x-0">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <m.div
                        key={active.key}
                        initial={{ opacity: 0, scale: 1.06 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.5, ease: EASE_OUT }}
                        className="absolute inset-0"
                      >
                        <Image
                          src={active.media.src}
                          alt={active.media.alt}
                          width={active.media.width}
                          height={active.media.height}
                          priority
                          sizes="(max-width: 1024px) 100vw, 42vw"
                          className={`h-full w-full object-cover ${active.objectPosition}`}
                        />
                      </m.div>
                    </AnimatePresence>
                  </m.div>
                </div>

                <div
                  data-ui="hero-pathway-card"
                  className="relative z-10 mx-3 -mt-14 rounded-outer border border-line bg-raised p-4 sm:mx-4 sm:p-5"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <m.div
                      key={active.key}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.22, ease: EASE_OUT }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <CategoryBadge category={active.key} />
                        <Link
                          href={`/explore?mode=all&category=${active.key}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                        >
                          Lihat jalur
                          <ArrowRightIcon width={13} height={13} />
                        </Link>
                      </div>

                      <p className="font-display mt-2.5 text-base font-bold text-ink">
                        {active.headline}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {active.chips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </m.div>
                  </AnimatePresence>
                </div>
              </m.div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
