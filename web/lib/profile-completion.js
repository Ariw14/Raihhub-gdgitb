// Kelengkapan profil untuk skor: cerminan input yang dibaca relevance.mjs (buildMatchVector).
// interest ← interests | cv_domains · skills ← skills | cv_skills · studyProgram ← major
// semester ← semester · experience ← experiences | cv_summary
import { PARAMETER_LABELS } from "./constants.mjs";
import { PARAMETER_WEIGHTS } from "./domain/relevance.mjs";

const has = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(String(v ?? "").trim()));

const CHECKS = {
  interest: (p) => has(p.interests) || has(p.cv_domains),
  skills: (p) => has(p.skills) || has(p.cv_skills),
  studyProgram: (p) => has(p.major),
  semester: (p) => Number(p.semester) > 0,
  experience: (p) => has(p.experiences) || has(p.cv_summary),
};

export function profileCompletion(profile = {}) {
  const factors = Object.entries(PARAMETER_WEIGHTS).map(([key, weight]) => ({
    key,
    label: PARAMETER_LABELS[key],
    weight,
    done: Boolean(CHECKS[key]?.(profile)),
  }));
  const percent = Math.round(factors.reduce((sum, f) => sum + (f.done ? f.weight : 0), 0) * 100);
  return { factors, percent, missing: factors.filter((f) => !f.done) };
}
