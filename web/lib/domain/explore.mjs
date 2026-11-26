/**
 * State Explore di URL, filter, urutan, dan paginasi bertahap.
 * Provenance: pola UrlManager + batas muat 25/batch LinkedIn Jobs
 * (docs/REA-LINKEDIN-INTEGRATION.md §3.3–3.4, §5.2), disesuaikan ke PRD §4.1.4.
 */
import { deadlineStatus, daysUntil } from "./deadline.mjs";

export const PAGE_SIZE = 25;
export const CATEGORIES = ["beasiswa", "magang", "lomba"];
export const SORTS = ["relevance", "deadline", "newest"];
export const WORK_SYSTEMS = ["remote", "onsite", "hybrid"];
export const COMPENSATIONS = ["berbayar", "tidak_berbayar", "pendanaan_penuh", "pendanaan_sebagian", "hadiah"];
export const DEADLINE_WINDOWS = { "7": 7, "30": 30, "90": 90 };
// Aditif (v2): filter jenjang. eligible_levels kosong = terbuka untuk semua jenjang.
export const EDUCATION_LEVELS = ["D3", "D4", "S1", "S2", "S3"];

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
const first = (v) => (Array.isArray(v) ? v[0] : v);

/** Normalisasi searchParams sekali di boundary. Nilai tidak dikenal dibuang. */
export function parseExploreState(searchParams = {}) {
  const get = (k) => {
    const v = first(searchParams[k]);
    return typeof v === "string" ? v.trim() : "";
  };
  const semester = Number(get("semester"));
  const page = Number(get("page"));
  const mode = get("mode") === "all" ? "all" : "for-you";
  return {
    mode,
    q: get("q").slice(0, 100),
    category: pick(get("category"), CATEGORIES, ""),
    domain: get("domain").slice(0, 40),
    semester: Number.isInteger(semester) && semester >= 1 && semester <= 14 ? semester : null,
    location: get("location").slice(0, 60),
    workSystem: pick(get("workSystem"), WORK_SYSTEMS, ""),
    compensation: pick(get("compensation"), COMPENSATIONS, ""),
    deadline: Object.hasOwn(DEADLINE_WINDOWS, get("deadline")) ? get("deadline") : "",
    level: pick(get("level"), EDUCATION_LEVELS, ""),
    sort: pick(get("sort"), SORTS, mode === "all" ? "newest" : "relevance"),
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, 40) : 1,
  };
}

export function toExploreQuery(state, overrides = {}) {
  const next = { ...state, ...overrides };
  const modeChanged = "mode" in overrides && overrides.mode !== state.mode;
  if (modeChanged && !("sort" in overrides) && state.sort === parseExploreState({ mode: state.mode }).sort) {
    next.sort = undefined;
  }
  const defaults = parseExploreState({ mode: next.mode });
  const params = new URLSearchParams();
  for (const key of ["mode", "q", "category", "domain", "semester", "location", "workSystem", "compensation", "deadline", "level", "sort", "page"]) {
    const value = next[key];
    if (value === null || value === undefined || value === "") continue;
    if (key === "mode" && value === "for-you") continue;
    if (key === "sort" && value === defaults.sort) continue;
    if (key === "page" && value === 1) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

const norm = (s) => String(s ?? "").toLowerCase();

function matchesQuery(opp, q) {
  if (!q) return true;
  const haystack = norm(
    [opp.title, opp.organizer, opp.summary, ...(opp.tags || []), ...(opp.domains || [])].join(" "),
  );
  return norm(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function filterOpportunities(list, state, today) {
  return list.filter((o) => {
    if (state.category && o.category !== state.category) return false;
    if (state.domain && !(o.domains || []).includes(state.domain)) return false;
    if (state.semester) {
      if (o.min_semester != null && state.semester < o.min_semester) return false;
      if (o.max_semester != null && state.semester > o.max_semester) return false;
    }
    if (state.location && !norm(o.location).includes(norm(state.location))) return false;
    if (state.workSystem && o.work_system !== state.workSystem) return false;
    if (state.compensation && o.compensation !== state.compensation) return false;
    if (state.level && o.eligible_levels?.length && !o.eligible_levels.includes(state.level)) return false;
    if (state.deadline) {
      const days = daysUntil(o.deadline, today);
      if (days === null || days < 0 || days > DEADLINE_WINDOWS[state.deadline]) return false;
    }
    if (deadlineStatus(o, today) === "expired") return false;
    return matchesQuery(o, state.q);
  });
}

const byDeadline = (a, b) => {
  if (!a.deadline && !b.deadline) return 0;
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return a.deadline.localeCompare(b.deadline);
};
const byNewest = (a, b) => String(b.updated_at ?? "").localeCompare(String(a.updated_at ?? ""));
const byScore = (a, b) => (b.match?.scorePercent ?? -1) - (a.match?.scorePercent ?? -1);

export function sortOpportunities(list, sort) {
  const comparators = {
    relevance: (a, b) => byScore(a, b) || byDeadline(a, b) || byNewest(a, b),
    deadline: (a, b) => byDeadline(a, b) || byScore(a, b),
    newest: (a, b) => byNewest(a, b) || byScore(a, b),
  };
  return [...list].sort(comparators[sort] || comparators.relevance);
}

export function paginate(list, page) {
  const visible = page * PAGE_SIZE;
  return { items: list.slice(0, visible), total: list.length, hasMore: list.length > visible };
}
