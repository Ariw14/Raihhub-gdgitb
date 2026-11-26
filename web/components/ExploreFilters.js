"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CATEGORY_LABELS,
  COMPENSATION_LABELS,
  DOMAIN_LABELS,
  WORK_SYSTEM_LABELS,
} from "@/lib/constants.mjs";
import { parseExploreState, toExploreQuery } from "@/lib/domain/explore.mjs";
import { SearchIcon, XIcon } from "./Icons";

const SORT_LABELS = { relevance: "Relevansi", deadline: "Tenggat terdekat", newest: "Terbaru" };
const DEADLINE_LABELS = { "7": "≤ 7 hari", "30": "≤ 30 hari", "90": "≤ 90 hari" };
const DOMAIN_FILTER_OPTIONS = Object.fromEntries(Object.entries(DOMAIN_LABELS).filter(([k]) => k !== "umum"));

function SelectField({ name, label, value, options, anyLabel = "Semua", onChange }) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted">
      {label}
      <select
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field h-9 py-1 text-sm"
      >
        {anyLabel !== null && <option value="">{anyLabel}</option>}
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ExploreFilters({ state, total }) {
  const router = useRouter();
  const [draft, setDraft] = useState({
    q: state.q,
    category: state.category,
    domain: state.domain,
    semester: state.semester ? String(state.semester) : "",
    location: state.location,
    workSystem: state.workSystem,
    compensation: state.compensation,
    deadline: state.deadline,
    sort: state.sort,
  });

  const activeFilterCount = [
    state.category,
    state.domain,
    state.semester,
    state.location,
    state.workSystem,
    state.compensation,
    state.deadline,
  ].filter(Boolean).length;

  const [filtersOpen, setFiltersOpen] = useState(activeFilterCount > 0);
  const hasAnyFilter = activeFilterCount > 0 || Boolean(state.q);
  const resetHref = `/explore${toExploreQuery(parseExploreState({ mode: state.mode }))}`;

  const updateDraft = (key) => (value) => setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedSemester = Number(draft.semester);
    const nextState = {
      ...state,
      q: draft.q.trim(),
      category: draft.category,
      domain: draft.domain,
      semester: Number.isInteger(parsedSemester) && parsedSemester >= 1 && parsedSemester <= 14 ? parsedSemester : null,
      location: draft.location.trim(),
      workSystem: draft.workSystem,
      compensation: draft.compensation,
      deadline: draft.deadline,
      sort: draft.sort,
      page: 1,
    };
    router.push(`/explore${toExploreQuery(nextState)}`, { scroll: false });
  };

  return (
    <form onSubmit={handleSubmit} className="mb-4 grid gap-3 border-y border-line py-4">
      <div className="flex gap-2">
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">Cari peluang</span>
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            name="q"
            value={draft.q}
            onChange={(e) => updateDraft("q")(e.target.value)}
            placeholder="Cari nama peluang, penyelenggara, bidang, atau keahlian"
            className="field field-search"
          />
          {draft.q && (
            <button
              type="button"
              onClick={() => updateDraft("q")("")}
              aria-label="Hapus kata kunci"
              className="absolute end-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
            >
              <XIcon width={14} height={14} />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-inner border border-line-strong px-3 text-sm font-medium hover:border-accent hover:text-accent lg:hidden"
        >
          Filter
          {activeFilterCount > 0 && (
            <span className="tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-page">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <div className={`${filtersOpen ? "grid" : "hidden"} grid-cols-2 gap-3 sm:grid-cols-4 lg:grid lg:grid-cols-8`}>
        <SelectField
          name="category"
          label="Kategori"
          value={draft.category}
          options={CATEGORY_LABELS}
          onChange={updateDraft("category")}
        />
        <SelectField
          name="domain"
          label="Bidang"
          value={draft.domain}
          options={DOMAIN_FILTER_OPTIONS}
          onChange={updateDraft("domain")}
        />
        <label className="grid gap-1 text-xs font-medium text-muted">
          Semester
          <input
            name="semester"
            type="number"
            min={1}
            max={14}
            value={draft.semester}
            onChange={(e) => updateDraft("semester")(e.target.value)}
            className="field h-9 py-1 text-sm"
          />
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted">
          Lokasi
          <input
            name="location"
            value={draft.location}
            onChange={(e) => updateDraft("location")(e.target.value)}
            className="field h-9 py-1 text-sm"
          />
        </label>
        <SelectField
          name="workSystem"
          label="Pelaksanaan"
          value={draft.workSystem}
          options={WORK_SYSTEM_LABELS}
          onChange={updateDraft("workSystem")}
        />
        <SelectField
          name="compensation"
          label="Kompensasi"
          value={draft.compensation}
          options={COMPENSATION_LABELS}
          onChange={updateDraft("compensation")}
        />
        <SelectField
          name="deadline"
          label="Tenggat"
          value={draft.deadline}
          options={DEADLINE_LABELS}
          onChange={updateDraft("deadline")}
        />
        <SelectField
          name="sort"
          label="Urutkan"
          value={draft.sort}
          options={SORT_LABELS}
          anyLabel={null}
          onChange={updateDraft("sort")}
        />
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" className="h-9 rounded-inner bg-accent px-4 text-sm font-semibold text-page hover:bg-accent-hover">
          Terapkan
        </button>
        {hasAnyFilter && (
          <Link href={resetHref} scroll={false} className="text-sm text-muted hover:text-ink">
            Reset filter
          </Link>
        )}
        <span className="ml-auto text-sm text-muted">
          <span className="tabular">{total}</span> peluang
        </span>
      </div>
    </form>
  );
}
