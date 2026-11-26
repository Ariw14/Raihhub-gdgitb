"use client";

import { useMemo, useState } from "react";
import { CATEGORY_LABELS, DOMAIN_LABELS } from "@/lib/constants.mjs";
import { scoreOpportunity } from "@/lib/domain/relevance.mjs";
import { DEFAULT_SAMPLE_PROFILE, SAMPLE_OPPORTUNITIES, SIMULATOR_OPTIONS } from "@/lib/landing-samples.mjs";
import SampleScoreCard from "./SampleScoreCard";

const SKILL_LABELS = { python: "Python", sql: "SQL", excel: "Excel", figma: "Figma", "public speaking": "Public speaking" };

function Bubbles({ legend, options, value, onPick, multiple = true }) {
  const selected = multiple ? value : [value];
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value: v, label }) => {
          const on = selected.includes(v);
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(v)}
              className={`min-h-tap rounded-full border px-3.5 text-sm transition-colors ${
                on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line-strong hover:border-accent"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const toOptions = (values, labels) => values.map((v) => ({ value: v, label: labels?.[v] ?? String(v) }));

/** "One live thing": skor dihitung live oleh scoreOpportunity() asli terhadap 3 peluang contoh. */
export default function LandingScoreSimulator() {
  const [profile, setProfile] = useState(DEFAULT_SAMPLE_PROFILE);
  // Functional update: klik beruntun tidak memakai state basi.
  const set = (key) => (v) => setProfile((p) => ({ ...p, [key]: v }));
  const toggle = (key) => (v) =>
    setProfile((p) => ({ ...p, [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] }));

  const ranked = useMemo(
    () =>
      SAMPLE_OPPORTUNITIES.map((opportunity) => ({
        opportunity,
        match: scoreOpportunity(profile, opportunity, { domainLabels: DOMAIN_LABELS }),
      })).sort((a, b) => (b.match.scorePercent ?? -1) - (a.match.scorePercent ?? -1)),
    [profile],
  );
  const top = ranked[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
      <form className="grid content-start gap-5" onSubmit={(e) => e.preventDefault()} aria-label="Profil simulasi">
        <Bubbles
          legend="Program studi"
          multiple={false}
          options={toOptions(SIMULATOR_OPTIONS.majors)}
          value={profile.major}
          onPick={set("major")}
        />
        <Bubbles
          legend="Semester"
          multiple={false}
          options={toOptions(SIMULATOR_OPTIONS.semesters)}
          value={profile.semester}
          onPick={set("semester")}
        />
        <Bubbles
          legend="Minat"
          options={toOptions(SIMULATOR_OPTIONS.interests, DOMAIN_LABELS)}
          value={profile.interests}
          onPick={toggle("interests")}
        />
        <Bubbles
          legend="Keahlian"
          options={toOptions(SIMULATOR_OPTIONS.skills, SKILL_LABELS)}
          value={profile.skills}
          onPick={toggle("skills")}
        />
        <Bubbles
          legend="Kategori diminati"
          options={toOptions(SIMULATOR_OPTIONS.categories, CATEGORY_LABELS)}
          value={profile.preferred_categories}
          onPick={toggle("preferred_categories")}
        />
      </form>

      <div className="grid content-start gap-3">
        <p aria-live="polite" className="text-sm text-muted">
          Teratas: <span className="font-semibold text-ink">{top.opportunity.title}</span>
          {top.match.scorePercent != null && (
            <>
              {" "}
              · <span className="tabular">{Math.round(top.match.scorePercent)}%</span>
            </>
          )}
        </p>
        <ol className="grid gap-3">
          {ranked.map(({ opportunity, match }, i) => (
            <SampleScoreCard key={opportunity.id} as="li" opportunity={opportunity} match={match} rank={i + 1} />
          ))}
        </ol>
        <p className="text-xs text-muted">
          Tiga peluang di atas adalah contoh ilustrasi, bukan lowongan nyata. Faktor tanpa data ditandai — dan tidak
          dihitung nol.
        </p>
      </div>
    </div>
  );
}
