"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import CategoryBadge from "@/components/CategoryBadge";
import { ArrowRightIcon } from "@/components/Icons";
import { CATEGORY_LABELS, DOMAIN_LABELS, PARAMETER_LABELS } from "@/lib/constants.mjs";
import { scoreOpportunity } from "@/lib/domain/relevance.mjs";
import { LANDING_MEDIA } from "@/lib/landing-media.mjs";
import { SAMPLE_OPPORTUNITIES, SIMULATOR_OPTIONS } from "@/lib/landing-samples.mjs";
import { EASE_OUT, SPRING_SNAPPY } from "./landing/LandingMotion";

const SKILL_LABELS = {
  python: "Python",
  sql: "SQL",
  excel: "Excel",
  figma: "Figma",
  "public speaking": "Public speaking",
};

const STUDENT_ROWS = [
  {
    id: "nadia",
    name: "Nadia Putri",
    majorLabel: "Informatika · S6",
    roleLabel: "Data & AI",
    thumb: LANDING_MEDIA.hero,
    profile: {
      major: "Teknik Informatika",
      level: "S1",
      semester: 6,
      interests: ["data_ai", "it"],
      skills: ["python", "sql"],
      preferred_categories: ["magang"],
    },
  },
  {
    id: "raka",
    name: "Raka Pratama",
    majorLabel: "DKV · S4",
    roleLabel: "UI/UX & Produk",
    thumb: LANDING_MEDIA.lomba,
    profile: {
      major: "Desain Komunikasi Visual",
      level: "S1",
      semester: 4,
      interests: ["desain", "it"],
      skills: ["figma"],
      preferred_categories: ["lomba"],
    },
  },
  {
    id: "salsa",
    name: "Salsa Aulia",
    majorLabel: "Statistika · S4",
    roleLabel: "Riset & Akademik",
    thumb: LANDING_MEDIA.beasiswa,
    profile: {
      major: "Statistika",
      level: "S1",
      semester: 4,
      interests: ["data_ai", "bisnis"],
      skills: ["public speaking", "excel"],
      preferred_categories: ["beasiswa"],
    },
  },
  {
    id: "bima",
    name: "Bima Sakti",
    majorLabel: "Manajemen · S6",
    roleLabel: "Bisnis & Analitik",
    thumb: LANDING_MEDIA.magang,
    profile: {
      major: "Manajemen",
      level: "S1",
      semester: 6,
      interests: ["bisnis", "data_ai"],
      skills: ["excel", "sql", "public speaking"],
      preferred_categories: ["magang"],
    },
  },
];

export default function LandingScoreSimulator() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [customSkills, setCustomSkills] = useState(null);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const currentRow = STUDENT_ROWS[activeIndex] ?? STUDENT_ROWS[0];
  const effectiveProfile = useMemo(
    () => ({
      ...currentRow.profile,
      skills: customSkills ?? currentRow.profile.skills,
    }),
    [currentRow, customSkills],
  );

  useEffect(() => {
    if (reduceMotion || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STUDENT_ROWS.length);
      setCustomSkills(null);
    }, 4200);
    return () => clearInterval(timer);
  }, [paused, reduceMotion]);

  useEffect(() => {
    const video = videoRef.current;
    const container = stageRef.current;
    if (!video || !container) return;
    if (reduceMotion) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [reduceMotion]);

  const ranked = useMemo(
    () =>
      SAMPLE_OPPORTUNITIES.map((opportunity) => ({
        opportunity,
        match: scoreOpportunity(effectiveProfile, opportunity, { domainLabels: DOMAIN_LABELS }),
      })).sort((a, b) => (b.match.scorePercent ?? -1) - (a.match.scorePercent ?? -1)),
    [effectiveProfile],
  );

  const top = ranked[0];
  const topScore = top.match.scorePercent == null ? null : Math.round(top.match.scorePercent);
  const topFactors = (top.match.breakdown || []).filter((item) => item.ratio != null).slice(0, 3);

  const pickRow = (index) => {
    setActiveIndex(index);
    setCustomSkills(null);
  };

  const toggleSkill = (skill) => {
    setPaused(true);
    const current = effectiveProfile.skills;
    const next = current.includes(skill)
      ? current.filter((item) => item !== skill)
      : [...current, skill];
    setCustomSkills(next);
  };

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative grid items-center gap-6 lg:grid-cols-12 lg:gap-0"
    >
      <div className="relative z-10 rounded-outer border border-line bg-surface p-4 sm:p-6 lg:col-span-7 lg:pr-12">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
            <span className="font-display text-sm font-bold text-ink">
              Profil Mahasiswa Contoh
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-full bg-raised px-3 py-1 text-xs font-semibold text-muted transition-colors hover:text-ink"
          >
            {paused ? "Putar otomatis" : "Otomatis aktif"}
          </button>
        </div>

        <div className="grid gap-2" role="tablist" aria-label="Pilih profil mahasiswa">
          {STUDENT_ROWS.map((row, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={row.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => pickRow(idx)}
                className={`relative grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-inner px-3.5 py-3 text-left transition-colors sm:grid-cols-[2.25rem_minmax(0,1.1fr)_minmax(0,0.9fr)_auto] ${
                  selected ? "bg-raised text-ink" : "bg-page/75 text-muted hover:bg-raised/70 hover:text-ink"
                }`}
              >
                {selected && (
                  <m.span
                    layoutId="sim-active-row"
                    transition={SPRING_SNAPPY}
                    className="pointer-events-none absolute inset-0 rounded-inner border-2 border-accent bg-accent-soft/45"
                  />
                )}

                <div className="relative z-10 h-9 w-9 overflow-hidden rounded-inner bg-surface">
                  <Image
                    src={row.thumb.src}
                    alt={row.name}
                    width={72}
                    height={72}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="relative z-10 min-w-0">
                  <p className="font-display truncate text-sm font-bold text-ink">{row.name}</p>
                  <p className="truncate text-xs text-muted">{row.majorLabel}</p>
                </div>

                <span className="relative z-10 hidden truncate text-xs text-muted sm:block">
                  {row.roleLabel}
                </span>

                <span
                  className={`relative z-10 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    selected
                      ? "bg-accent-soft text-accent"
                      : "bg-surface text-muted"
                  }`}
                >
                  {CATEGORY_LABELS[row.profile.preferred_categories[0]]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-2">
          <p className="mb-2 text-xs font-semibold text-muted">
            Keahlian aktif ({currentRow.name})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SIMULATOR_OPTIONS.skills.map((skill) => {
              const on = effectiveProfile.skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleSkill(skill)}
                  className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    on
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-raised text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {SKILL_LABELS[skill]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative z-20 lg:col-span-5 lg:-ml-6">
        <div className="overflow-hidden rounded-outer border border-line bg-raised shadow-[0_22px_50px_-18px_rgba(15,23,42,0.16)]">
          <div className="flex items-center justify-between gap-2 border-b border-line bg-surface/75 px-4 py-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong/60" />
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-raised px-3 py-1 text-xs font-medium text-ink">
              <span className="h-2 w-2 rounded-full bg-dot-ok" aria-hidden="true" />
              <span>raihhub-gdgitb.vercel.app</span>
            </div>
            <Link
              href="/explore?mode=all"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              Buka
              <ArrowRightIcon width={12} height={12} />
            </Link>
          </div>

          <div className="p-4 sm:p-5">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-inner border border-line bg-page">
              <video
                ref={videoRef}
                src="/videos/raihhub-showcase-light.webm"
                poster="/videos/raihhub-showcase-light-poster.jpg"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label="Cuplikan interaktif penggunaan RaihHub"
                className="h-full w-full object-cover"
              />
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={`${currentRow.id}-${top.opportunity.id}-${topScore}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.42, ease: EASE_OUT }}
                className="mt-4 rounded-inner border border-line bg-page p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-accent">Paling cocok</span>
                      <CategoryBadge category={top.opportunity.category} />
                    </div>
                    <h3 className="font-display mt-2 truncate text-lg font-bold text-ink">
                      {top.opportunity.title}
                    </h3>
                    <p className="truncate text-xs text-muted">
                      Untuk {currentRow.name} ({currentRow.majorLabel})
                    </p>
                  </div>
                  <div className="tabular shrink-0 text-right">
                    <span className="font-display block text-3xl font-bold leading-none text-accent">
                      {topScore ?? "–"}
                      {topScore != null && <span className="text-base font-semibold">%</span>}
                    </span>
                    <span className="mt-1 block text-xs text-muted">{top.match.category}</span>
                  </div>
                </div>

                <dl className="mt-4 grid gap-2">
                  {topFactors.map((factor) => (
                    <div
                      key={factor.key}
                      className="grid grid-cols-[5.75rem_minmax(0,1fr)_2.5rem] items-center gap-2.5 text-xs"
                    >
                      <dt className="truncate text-muted">{PARAMETER_LABELS[factor.key]}</dt>
                      <dd className="meter" aria-hidden="true">
                        <span style={{ transform: `scaleX(${factor.ratio})` }} />
                      </dd>
                      <dd className="tabular text-right font-semibold text-ink">
                        {Math.round(factor.ratio * 100)}%
                      </dd>
                    </div>
                  ))}
                </dl>
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
