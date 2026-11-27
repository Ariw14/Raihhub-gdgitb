"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { ArrowRightIcon } from "@/components/Icons";
import {
  COMPENSATION_LABELS,
  compensationsForCategories,
  workSystemLabelsForCategories,
  workSystemsForCategories,
} from "@/lib/constants.mjs";
import { LANDING_MEDIA } from "@/lib/landing-media.mjs";
import { EASE_OUT, MotionReveal } from "./LandingMotion";

const PILLAR_CHAPTERS = [
  {
    key: "magang",
    index: "01",
    title: "Magang",
    summary: "Pengalaman industri yang selaras dengan jurusan, semester, dan ketersediaan waktumu.",
    caption: "Magang industri · Remote, On-site, atau Hybrid",
    media: LANDING_MEDIA.magang,
  },
  {
    key: "beasiswa",
    index: "02",
    title: "Beasiswa",
    summary: "Pendanaan studi penuh maupun sebagian yang tersaring otomatis sesuai jenjang dan fokus akademik.",
    caption: "Dukungan studi · Pendanaan penuh & sebagian",
    media: LANDING_MEDIA.beasiswa,
  },
  {
    key: "lomba",
    index: "03",
    title: "Kompetisi",
    summary: "Ajang karya, hackathon, dan lomba nasional untuk memperkuat portofolio sebelum lulus.",
    caption: "Kompetisi & karya · Online, Offline, atau Hybrid",
    media: LANDING_MEDIA.lomba,
  },
];

function metadataLineForCategory(category) {
  const workLabels = workSystemLabelsForCategories([category]);
  const work = workSystemsForCategories([category]).map((code) => workLabels[code] ?? code);
  const comp = compensationsForCategories([category]).map((code) => COMPENSATION_LABELS[code] ?? code);
  return [...work, ...comp].join(" · ");
}

export default function LandingPillars() {
  const [activeKey, setActiveKey] = useState("magang");
  const tabRefs = useRef([]);
  const active = PILLAR_CHAPTERS.find((item) => item.key === activeKey) ?? PILLAR_CHAPTERS[0];

  function handleTabKeyDown(event, index) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (index + delta + PILLAR_CHAPTERS.length) % PILLAR_CHAPTERS.length;
    const nextChapter = PILLAR_CHAPTERS[nextIndex];
    setActiveKey(nextChapter.key);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section id="peluang" aria-labelledby="judul-peluang" className="bg-page">
      <div className="mx-auto max-w-6xl px-gutter py-16 sm:py-24 lg:py-32">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <MotionReveal direction="left">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-muted">
                Jalur peluang
              </p>
              <h2
                id="judul-peluang"
                className="font-display mt-3 max-w-[16ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink"
              >
                Tiga jalur, satu ritme persiapan.
              </h2>
              <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-muted">
                Setiap kategori menyesuaikan tujuan, sistem pelaksanaan, dan kompensasi yang benar-benar relevan, bukan filter seragam.
              </p>
            </MotionReveal>

            <MotionReveal direction="up" delay={0.1} className="mt-10">
              <div
                className="divide-y divide-line border-y border-line"
                role="tablist"
                aria-label="Detail jalur peluang"
              >
                {PILLAR_CHAPTERS.map((item, idx) => {
                  const selected = item.key === active.key;
                  const metaLine = metadataLineForCategory(item.key);
                  return (
                    <div key={item.key} className="relative overflow-hidden py-5 sm:py-6">
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-5 left-0 top-5 w-[2px] origin-top rounded-full bg-accent transition-[transform,opacity] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:bottom-6 sm:top-6 ${
                          selected ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                        }`}
                      />

                      <div
                        className={`pr-4 transition-transform duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          selected ? "translate-x-4" : "translate-x-0"
                        }`}
                      >
                        <button
                          ref={(el) => {
                            tabRefs.current[idx] = el;
                          }}
                          id={`tab-${item.key}`}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          aria-controls={`panel-${item.key}`}
                          onClick={() => setActiveKey(item.key)}
                          onKeyDown={(e) => handleTabKeyDown(e, idx)}
                          className="group flex w-full items-baseline justify-between gap-4 text-left"
                        >
                          <span className="flex items-baseline gap-4">
                            <span
                              className={`tabular text-xs font-medium transition-colors duration-300 ${
                                selected ? "text-accent" : "text-muted"
                              }`}
                            >
                              {item.index}
                            </span>
                            <span
                              className={`font-display text-2xl font-bold tracking-[-0.02em] transition-colors duration-300 sm:text-[1.75rem] ${
                                selected ? "text-ink" : "text-muted group-hover:text-ink"
                              }`}
                            >
                              {item.title}
                            </span>
                          </span>
                          <span
                            className={`text-xs font-medium transition-opacity duration-300 ${
                              selected ? "opacity-0" : "text-muted opacity-70 group-hover:opacity-100"
                            }`}
                          >
                            Lihat
                          </span>
                        </button>

                        <div
                          id={`panel-${item.key}`}
                          role="tabpanel"
                          aria-labelledby={`tab-${item.key}`}
                          aria-hidden={!selected}
                          className={`grid transition-[grid-template-rows] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            selected ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <div
                              className={`pl-8 pt-3 transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                selected ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"
                              }`}
                            >
                              <p className="max-w-[44ch] text-sm leading-relaxed text-muted sm:text-base">
                                {item.summary}
                              </p>
                              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line/70 pt-3.5">
                                <p className="text-xs font-medium text-muted">{metaLine}</p>
                                <Link
                                  href={`/explore?mode=all&category=${item.key}`}
                                  tabIndex={selected ? 0 : -1}
                                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-accent"
                                >
                                  Jelajahi {item.title.toLowerCase()}
                                  <ArrowRightIcon
                                    width={15}
                                    height={15}
                                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                                  />
                                </Link>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </MotionReveal>
          </div>

          <MotionReveal direction="shutter" delay={0.12} className="lg:sticky lg:top-24 lg:col-span-6">
            <figure>
              <div className="relative aspect-[4/4.6] w-full overflow-hidden rounded-outer border border-line bg-surface">
                {PILLAR_CHAPTERS.map((chapter) => {
                  const isCurrent = chapter.key === active.key;
                  return (
                    <div
                      key={chapter.key}
                      aria-hidden={!isCurrent}
                      className={`absolute inset-0 transition-[opacity,transform] duration-[560ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isCurrent
                          ? "z-10 scale-100 opacity-100"
                          : "pointer-events-none z-0 scale-[1.035] opacity-0"
                      }`}
                    >
                      <Image
                        src={chapter.media.src}
                        alt={chapter.media.alt}
                        width={chapter.media.width}
                        height={chapter.media.height}
                        sizes="(max-width: 1024px) 100vw, 48vw"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  );
                })}
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-4 text-xs text-muted">
                <AnimatePresence mode="wait" initial={false}>
                  <m.span
                    key={active.key}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                  >
                    {active.caption}
                  </m.span>
                </AnimatePresence>
                <span className="tabular font-medium text-ink">{active.index} / 03</span>
              </figcaption>
            </figure>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
