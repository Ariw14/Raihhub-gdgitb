import Link from "next/link";
import {
  COMPENSATION_LABELS,
  DOMAIN_LABELS,
  PROFILE_SCOPE_LABELS,
  WORK_SYSTEM_LABELS,
  compensationsForCategories,
  workSystemLabelsForCategories,
  workSystemsForCategories,
} from "@/lib/constants.mjs";
import { EDUCATION_LEVELS, toExploreQuery } from "@/lib/domain/explore.mjs";
import ExploreFilterForm from "./ExploreFilterForm";
import { FilterIcon, SearchIcon, XIcon } from "./Icons";

export const SORT_LABELS = { relevance: "Relevansi", deadline: "Tenggat terdekat", newest: "Terbaru" };
const DEADLINE_LABELS = { "7": "≤ 7 hari", "30": "≤ 30 hari", "90": "≤ 90 hari" };
const LEVEL_LABELS = Object.fromEntries(EDUCATION_LEVELS.map((l) => [l, l]));
const DOMAIN_FILTER_OPTIONS = Object.fromEntries(Object.entries(DOMAIN_LABELS).filter(([k]) => k !== "umum"));

function Select({ name, label, value, options, anyLabel = "Semua" }) {
  return (
    <label className="grid min-w-0 gap-1 text-xs font-medium text-muted">
      {label}
      <select name={name} defaultValue={value} className="field min-w-0 text-sm text-ink">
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

function Input({ name, label, value, ...props }) {
  return (
    <label className="grid min-w-0 gap-1 text-xs font-medium text-muted">
      {label}
      <input name={name} defaultValue={value ?? ""} className="field min-w-0 text-sm text-ink" {...props} />
    </label>
  );
}

/** Chip filter aktif: tiap chip = Link yang menghapus satu filter (tanpa JS). */
function ActiveChips({ state, workSystemLabels }) {
  const chips = [
    state.q && ["q", `“${state.q}”`],
    state.location && ["location", state.location],
    state.workSystem && ["workSystem", workSystemLabels[state.workSystem] || WORK_SYSTEM_LABELS[state.workSystem]],
    state.level && ["level", `Jenjang ${state.level}`],
    state.semester && ["semester", `Semester ${state.semester}`, null],
    state.compensation && ["compensation", COMPENSATION_LABELS[state.compensation]],
    state.scope && ["scope", `Cakupan ${PROFILE_SCOPE_LABELS[state.scope] || state.scope}`],
    state.deadline && ["deadline", `Tenggat ${DEADLINE_LABELS[state.deadline]}`],
    state.domain && ["domain", DOMAIN_LABELS[state.domain] || state.domain],
  ].filter(Boolean);
  if (!chips.length) return null;
  return (
    <ul aria-label="Filter aktif" className="flex flex-wrap gap-2">
      {chips.map(([key, label, empty = ""]) => (
        <li key={key}>
          <Link
            href={`/explore${toExploreQuery(state, { [key]: empty, page: 1 })}`}
            scroll={false}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-accent-soft pl-3 pr-2 text-xs font-medium text-accent hover:bg-accent hover:text-on-accent"
          >
            {label}
            <XIcon width={13} height={13} />
            <span className="sr-only">Hapus filter</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ExploreFilters({ state, total }) {
  const activeCategories = state.category ? [state.category] : [];
  const workSystemKeys = state.category ? workSystemsForCategories(activeCategories) : Object.keys(WORK_SYSTEM_LABELS);
  const workSystemLabels = state.category ? workSystemLabelsForCategories(activeCategories) : WORK_SYSTEM_LABELS;
  const workSystemOptions = Object.fromEntries(workSystemKeys.map((k) => [k, workSystemLabels[k]]));
  const compensationKeys = state.category ? compensationsForCategories(activeCategories) : Object.keys(COMPENSATION_LABELS);
  const compensationOptions = Object.fromEntries(compensationKeys.map((k) => [k, COMPENSATION_LABELS[k]]));
  const moreCount = [
    state.location,
    state.deadline,
    state.domain,
    state.semester,
    state.compensation,
    state.level,
    workSystemKeys.length > 0 ? state.workSystem : "",
  ].filter(Boolean).length;
  const hasAny = moreCount > 0 || state.q || state.scope || state.category;
  const resetHref = `/explore${toExploreQuery({ mode: state.mode, page: 1 }, {})}`;

  return (
    <div className="mb-5 grid min-w-0 gap-3 rounded-outer border border-line bg-raised p-3.5 sm:p-4">
      <ExploreFilterForm
        controls={
          <>
            {hasAny && (
              <Link href={resetHref} scroll={false} className="btn btn-quiet px-3">
                Reset
              </Link>
            )}
            <p className="ml-auto text-sm text-muted">
              <span className="tabular font-semibold text-ink">{total}</span> peluang
            </p>
          </>
        }
      >
        <input type="hidden" name="mode" value={state.mode === "all" ? "all" : ""} />
        <input type="hidden" name="category" value={state.category} />
        <div className="grid gap-2.5 lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))] lg:items-end lg:gap-3">
          <label className="grid min-w-0 gap-1 text-xs font-medium text-muted">
            Cari
            <span className="relative block">
              <SearchIcon className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                name="q"
                defaultValue={state.q}
                placeholder="Nama peluang, penyelenggara, bidang, keahlian"
                className="field ps-10 pe-9 text-sm text-ink"
              />
            </span>
          </label>
          <div className="grid grid-cols-2 gap-2.5 lg:contents">
            <Select name="scope" label="Cakupan" value={state.scope} options={PROFILE_SCOPE_LABELS} />
            <Select name="sort" label="Urutkan" value={state.sort} options={SORT_LABELS} anyLabel={null} />
          </div>
        </div>

        <details className="group" open={moreCount > 0}>
          <summary className="inline-flex min-h-tap items-center gap-2 rounded-inner text-sm font-medium text-muted hover:text-ink">
            <FilterIcon width={16} height={16} />
            Filter lainnya
            {moreCount > 0 && (
              <span className="tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-on-accent">
                {moreCount}
              </span>
            )}
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            <Input name="location" label="Lokasi" value={state.location} placeholder="mis. Bandung" />
            <Select name="deadline" label="Tenggat" value={state.deadline} options={DEADLINE_LABELS} />
            {workSystemKeys.length > 0 && (
              <Select name="workSystem" label="Sistem pelaksanaan" value={state.workSystem} options={workSystemOptions} />
            )}
            <Select name="level" label="Jenjang pendidikan" value={state.level} options={LEVEL_LABELS} />
            <Input name="semester" label="Semester" value={state.semester ?? ""} type="number" min={1} max={14} inputMode="numeric" />
            <Select name="compensation" label="Kompensasi" value={state.compensation} options={compensationOptions} />
            <Select name="domain" label="Bidang" value={state.domain} options={DOMAIN_FILTER_OPTIONS} />
          </div>
        </details>
      </ExploreFilterForm>
      <ActiveChips state={state} workSystemLabels={workSystemLabels} />
    </div>
  );
}
