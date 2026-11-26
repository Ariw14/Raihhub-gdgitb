"use client";

import { useState } from "react";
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
import { EASE_OUT, MotionReveal, SPRING_SNAPPY } from "./LandingMotion";

const PILLAR_CHAPTERS = [
  {
    key: "magang",
    title: "Magang",
    summary: "Pengalaman industri yang selaras dengan jurusan, semester, dan ketersediaan waktumu.",
    caption: "Magang industri · Remote, On-site, atau Hybrid",
    media: LANDING_MEDIA.magang,
    accentClass: "text-cat-magang",
    dotClass: "bg-cat-magang-dot",
    softClass: "bg-cat-magang-soft text-cat-magang",
  },
  {
    key: "beasiswa",
    title: "Beasiswa",
    summary: "Pendanaan studi penuh maupun sebagian yang tersaring otomatis sesuai jenjang dan fokus akademik.",
    caption: "Dukungan studi · Pendanaan penuh & sebagian",
    media: LANDING_MEDIA.beasiswa,
    accentClass: "text-cat-beasiswa",
    dotClass: "bg-cat-beasiswa-dot",
    softClass: "bg-cat-beasiswa-soft text-cat-beasiswa",
  },
  {
    key: "lomba",
    title: "Kompetisi",
    summary: "Ajang karya, hackathon, dan lomba nasional untuk memperkuat portofolio sebelum lulus.",
    caption: "Kompetisi & karya · Online, Offline, atau Hybrid",
    media: LANDING_MEDIA.lomba,
    accentClass: "text-cat-lomba",
    dotClass: "bg-cat-lomba-dot",
    softClass: "bg-cat-lomba-soft text-cat-lomba",
  },
];

function tagsForCategory(category) {
  const workLabels = workSystemLabelsForCategories([category]);
  const work = workSystemsForCategories([category]).map((code) => ({
    key: `work-${code}`,
    label: workLabels[code] ?? code,
  }));
  const comp = compensationsForCategories([category]).map((code) => ({
    key: `comp-${code}`,
    label: COMPENSATION_LABELS[code] ?? code,
  }));
  return [...work, ...comp];
}

export default function LandingPillars() {
  const [activeKey, setActiveKey] = useState("magang");
  const active = PILLAR_CHAPTERS.find((item) => item.key === activeKey) ?? PILLAR_CHAPTERS[0];

  return (
    <section id="peluang" aria-labelledby="judul-peluang" className="bg-page">
      <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <MotionReveal>
              <h2
                id="judul-peluang"
                className="font-display max-w-[16ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink"
              >
                Tiga jalur, satu ritme persiapan.
              </h2>
              <p className="mt-4 max-w-[44ch] text-base text-muted">
                Setiap kategori menyesuaikan tujuan, sistem pelaksanaan, dan kompensasi yang benar-benar relevan, bukan filter seragam.
              </p>
            </MotionReveal>

            <div className="mt-10 grid gap-3" role="tablist" aria-label="Detail jalur peluang">
              {PILLAR_CHAPTERS.map((item) => {
                const selected = item.key === active.key;
                const tags = tagsForCategory(item.key);
                return (
                  <div
                    key={item.key}
                    className={`relative rounded-outer p-5 transition-colors sm:p-6 ${
                      selected ? "bg-raised" : "bg-surface/65 hover:bg-surface"
                    }`}
                  >
                    {selected && (
                      <m.span
                        layoutId="pillar-chapter-surface"
                        transition={SPRING_SNAPPY}
                        className="pointer-events-none absolute inset-0 rounded-outer bg-raised"
                      />
                    )}
                    <div className="relative z-10">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveKey(item.key)}
                        className="flex w-full items-center justify-between gap-4 text-left"
                      >
                        <span className="flex items-center gap-3">
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotClass}`} aria-hidden="true" />
                          <span className={`font-display text-2xl font-bold ${selected ? item.accentClass : "text-ink"}`}>
                            {item.title}
                          </span>
                        </span>
                        <span className="text-sm font-medium text-muted">
                          {selected ? "Aktif" : "Pilih"}
                        </span>
                      </button>

                      <p className="mt-2.5 max-w-[46ch] text-sm leading-relaxed text-muted sm:text-base">
                        {item.summary}
                      </p>

                      {selected && (
                        <m.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, ease: EASE_OUT }}
                          className="mt-4 flex flex-wrap items-center justify-between gap-4"
                        >
                          <div className="flex flex-wrap gap-2">
                            {tags.map((tag) => (
                              <span
                                key={tag.key}
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${item.softClass}`}
                              >
                                {tag.label}
                              </span>
                            ))}
                          </div>
                          <Link
                            href={`/explore?mode=all&category=${item.key}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                          >
                            Jelajahi {item.title.toLowerCase()}
                            <ArrowRightIcon width={15} height={15} />
                          </Link>
                        </m.div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <MotionReveal delay={0.1} className="lg:sticky lg:top-24 lg:col-span-6">
            <figure>
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-outer bg-surface">
                <AnimatePresence mode="popLayout" initial={false}>
                  <m.div
                    key={active.key}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE_OUT }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={active.media.src}
                      alt={active.media.alt}
                      width={active.media.width}
                      height={active.media.height}
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="h-full w-full object-cover object-top"
                    />
                  </m.div>
                </AnimatePresence>
              </div>
              <figcaption className="mt-3 text-meta text-muted">{active.caption}</figcaption>
            </figure>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}

