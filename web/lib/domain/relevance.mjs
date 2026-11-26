/**
 * Skor relevansi RaihHub (Hybrid Personalization, 5 parameter).
 * Provenance:
 * - Rumus & bobot: docs/PRD.md §6.2–§6.6.
 * - Normalisasi parameter kosong & format alasan: rekonstruksi REA di
 *   branches/REAahnap/Rea-Linkin/reconstruction/src/domain/opportunityMatcher.mjs.
 * - Prodi & semester memakai aturan; minat, keahlian, pengalaman dibantu embedding (abstrak §6).
 */
import { err, ok } from "./result.mjs";

export const PARAMETER_WEIGHTS = Object.freeze({
  interest: 0.25,
  skills: 0.25,
  studyProgram: 0.2,
  semester: 0.15,
  experience: 0.15,
});

const TAG_WEIGHT = 0.7;
const VECTOR_WEIGHT = 0.3;
const GENERAL_MAJOR_MATCH = 0.7;
const MAX_ACTIVITY_BOOST = 5;
const MAX_PREFERENCE_BOOST = 3;
const STRONG_FACTOR = 0.75;

// gemini-embedding-001: tidak relevan ≈ 0.57, relevan ≈ 0.68–0.80 (kalibrasi scraper-service 001_init.sql)
const SIMILARITY_FLOOR = 0.55;
const SIMILARITY_SPAN = 0.25;

const MAJOR_STOPWORDS = new Set(["teknik", "ilmu", "program", "studi", "sarjana", "pendidikan", "jurusan", "sains"]);

export function classifyRelevanceScore(scorePercent) {
  if (scorePercent >= 80) return "Sangat Relevan";
  if (scorePercent >= 60) return "Relevan";
  if (scorePercent >= 40) return "Cukup Relevan";
  return "Relevansi Rendah";
}

export function computeRelevance(matchVector, labels = {}) {
  if (!matchVector || typeof matchVector !== "object") {
    return err("INVALID_MATCH_VECTOR", "Match vector must be a non-null object");
  }

  let activeWeightSum = 0;
  let weightedScoreSum = 0;
  const activeDimensions = [];

  for (const [key, baseWeight] of Object.entries(PARAMETER_WEIGHTS)) {
    const ratio = matchVector[key];
    if (ratio === null || ratio === undefined) continue;
    if (typeof ratio !== "number" || Number.isNaN(ratio) || ratio < 0 || ratio > 1) {
      return err("OUT_OF_RANGE_SCORE", `Parameter "${key}" must be within [0, 1]`, { parameter: key, value: ratio });
    }
    activeWeightSum += baseWeight;
    weightedScoreSum += ratio * baseWeight;
    activeDimensions.push({ key, ratio, baseWeight });
  }

  if (activeWeightSum === 0) {
    return err("EMPTY_PARAMETERS", "At least one personalization parameter must be present");
  }

  const scorePercent = Number(((weightedScoreSum / activeWeightSum) * 100).toFixed(1));
  return ok({
    scorePercent,
    category: classifyRelevanceScore(scorePercent),
    normalizedFromWeight: Number(activeWeightSum.toFixed(2)),
    rationale: buildRationale(activeDimensions, labels),
    breakdown: activeDimensions.map(({ key, ratio, baseWeight }) => ({ key, ratio, weight: baseWeight })),
    isEligibilityGuarantee: false,
  });
}

function buildRationale(activeDimensions, labels) {
  const strong = new Set(activeDimensions.filter((d) => d.ratio >= STRONG_FACTOR).map((d) => d.key));
  if (strong.size === 0) return "Ditampilkan untuk eksplorasi terbuka di luar fokus profil utama.";

  const parts = [];
  if (labels.skillLabel && strong.has("skills")) parts.push(`keahlian ${labels.skillLabel}`);
  if (labels.interestLabel && strong.has("interest")) parts.push(`minat ${labels.interestLabel}`);
  if (labels.studyProgramLabel && strong.has("studyProgram")) parts.push(`program studi ${labels.studyProgramLabel}`);
  if (labels.semesterLabel && strong.has("semester")) parts.push(labels.semesterLabel);

  if (parts.length === 0) return "Direkomendasikan karena sesuai dengan profil akademik dan pengalaman kamu.";
  return `Direkomendasikan karena sesuai dengan ${parts.slice(0, 3).join(" dan ")}.`;
}

const norm = (s) => String(s ?? "").toLowerCase().trim();
const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function scaleSimilarity(similarity) {
  if (similarity === null || similarity === undefined || Number.isNaN(Number(similarity))) return null;
  return clamp01((Number(similarity) - SIMILARITY_FLOOR) / SIMILARITY_SPAN);
}

function blend(ruleRatio, vectorRatio) {
  if (vectorRatio === null) return ruleRatio;
  return clamp01(TAG_WEIGHT * ruleRatio + VECTOR_WEIGHT * vectorRatio);
}

function skillMatches(tag, skill) {
  if (tag.length < 2 || skill.length < 2) return false;
  return tag === skill || (Math.min(tag.length, skill.length) >= 3 && (tag.includes(skill) || skill.includes(tag)));
}

function majorMatches(userMajor, eligibleMajor) {
  const a = norm(userMajor);
  const b = norm(eligibleMajor);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const words = (s) => s.split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !MAJOR_STOPWORDS.has(w));
  const bw = new Set(words(b));
  return words(a).some((w) => bw.has(w));
}

export function userSkillNames(profile) {
  const fromProfile = (profile.skills || []).map((s) => norm(typeof s === "string" ? s : s?.name));
  return [...new Set([...fromProfile, ...(profile.cv_skills || []).map(norm)].filter(Boolean))];
}

function interestMatch(profile, opp, vector, domainLabels) {
  const interests = new Set((profile.interests?.length ? profile.interests : profile.cv_domains || []).map(norm));
  if (interests.size === 0) return { ratio: null };
  const domains = (opp.domains || []).map(norm).filter((d) => d !== "umum");
  if (domains.length === 0) return { ratio: vector };
  const hits = domains.filter((d) => interests.has(d));
  return {
    ratio: blend(hits.length / domains.length, vector),
    label: hits.length ? domainLabels[hits[0]] || hits[0] : undefined,
  };
}

function skillsMatch(profile, opp, vector) {
  const skills = userSkillNames(profile);
  if (skills.length === 0) return { ratio: null };
  const tags = (opp.tags || []).map(norm).filter(Boolean);
  if (tags.length === 0) return { ratio: vector };
  const hits = tags.filter((t) => skills.some((s) => skillMatches(t, s)));
  return {
    ratio: blend(Math.min(1, hits.length / Math.min(tags.length, 3)), vector),
    label: hits[0],
  };
}

function studyProgramMatch(profile, opp) {
  if (!norm(profile.major)) return { ratio: null };
  const majors = opp.eligible_majors || [];
  if (majors.length === 0 || opp.is_general) return { ratio: GENERAL_MAJOR_MATCH };
  const matched = majors.some((m) => majorMatches(profile.major, m));
  return { ratio: matched ? 1 : 0, label: matched ? profile.major : undefined };
}

function semesterMatch(profile, opp) {
  const semester = Number(profile.semester);
  if (!Number.isInteger(semester) || semester < 1) return { ratio: null };
  const min = opp.min_semester ?? null;
  const max = opp.max_semester ?? null;
  if (min === null && max === null) return { ratio: null };
  const inRange = (min === null || semester >= min) && (max === null || semester <= max);
  return { ratio: inRange ? 1 : 0, label: inRange ? `semester ${semester} kamu` : undefined };
}

function experienceMatch(profile, opp, vector) {
  const kinds = new Set((profile.experiences || []).map((e) => norm(e?.kind)).filter(Boolean));
  const hasExperience = kinds.size > 0 || Boolean(norm(profile.cv_summary));
  if (!hasExperience) return { ratio: null };
  const expected = (opp.experience_expected || []).map(norm);
  if (expected.length === 0) return { ratio: vector };
  const hits = expected.filter((k) => kinds.has(k));
  return { ratio: blend(hits.length / expected.length, vector) };
}

/** Bandingkan profil dengan satu peluang → nilai kecocokan 0..1 per parameter (null = data belum cukup). */
export function buildMatchVector(profile, opp, domainLabels = {}) {
  const vector = scaleSimilarity(opp.similarity);
  const interest = interestMatch(profile, opp, vector, domainLabels);
  const skills = skillsMatch(profile, opp, vector);
  const studyProgram = studyProgramMatch(profile, opp);
  const semester = semesterMatch(profile, opp);
  const experience = experienceMatch(profile, opp, vector);
  return {
    vector: {
      interest: interest.ratio,
      skills: skills.ratio,
      studyProgram: studyProgram.ratio,
      semester: semester.ratio,
      experience: experience.ratio,
    },
    labels: {
      interestLabel: interest.label,
      skillLabel: skills.label,
      studyProgramLabel: studyProgram.label,
      semesterLabel: semester.label,
    },
  };
}

/**
 * Sinyal aktivitas (PRD §6.7): bidang dari peluang yang disimpan memberi dorongan kecil,
 * dibatasi MAX_ACTIVITY_BOOST poin dan tidak mengubah minat di profil.
 */
export function activityBoost(opp, savedDomainCounts = {}) {
  const hits = (opp.domains || [])
    .filter((d) => d !== "umum")
    .reduce((n, d) => n + Math.min(savedDomainCounts[d] || 0, 2), 0);
  return Math.min(MAX_ACTIVITY_BOOST, hits * 1.5);
}

/**
 * Preferensi (PRD §4.1.5 butir 2): kategori, lokasi, sistem pelaksanaan, kompensasi, cakupan.
 * Hanya penguat urutan kecil; tidak menyaring peluang.
 */
export function preferenceBoost(profile, opp) {
  const has = (list, value) => Boolean(value) && (list || []).map(norm).includes(norm(value));
  let points = 0;
  if (has(profile.preferred_categories, opp.category)) points += 2;
  if (has(profile.pref_work_systems, opp.work_system)) points += 1;
  if (has(profile.pref_compensation, opp.compensation)) points += 1;
  if (has(profile.pref_scope, opp.scope)) points += 1;
  const location = norm(opp.location);
  if (location && (profile.pref_locations || []).some((l) => norm(l) && location.includes(norm(l)))) points += 1;
  return Math.min(MAX_PREFERENCE_BOOST, points);
}

export function scoreOpportunity(profile, opp, { domainLabels = {}, savedDomainCounts = {} } = {}) {
  const { vector, labels } = buildMatchVector(profile, opp, domainLabels);
  const result = computeRelevance(vector, labels);
  if (!result.ok) {
    return {
      scorePercent: null,
      category: null,
      rationale: "Lengkapi profil agar RaihHub bisa mengurutkan peluang untukmu.",
      breakdown: [],
      isEligibilityGuarantee: false,
    };
  }
  const activity = activityBoost(opp, savedDomainCounts);
  const preference = preferenceBoost(profile, opp);
  const scorePercent = Math.min(100, Number((result.value.scorePercent + activity + preference).toFixed(1)));
  return {
    ...result.value,
    scorePercent,
    baseScorePercent: result.value.scorePercent,
    activityBoost: activity,
    preferenceBoost: preference,
    category: classifyRelevanceScore(scorePercent),
  };
}
