/**
 * Skor relevansi RaihHub (Hybrid Personalization, 5 parameter).
 * - Parameter kosong dinormalisasi agar mahasiswa baru tidak dihukum.
 * - Prodi & semester memakai aturan; minat, keahlian, pengalaman dibantu embedding.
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
const CATEGORY_PREFERENCE_BOOST = 8;
const MAX_OTHER_PREFERENCE_BOOST = 3;
const SCOPE_MISMATCH_PENALTY = 6;
const STRONG_FACTOR = 0.75;

const SIMILARITY_FLOOR = 0.55;
const SIMILARITY_SPAN = 0.25;

const SKILL_LEVEL_WEIGHTS = Object.freeze({
  pemula: 0.85,
  menengah: 0.95,
  mahir: 1.0,
});

const EXPERIENCE_LABELS = Object.freeze({
  organisasi: "pengalaman organisasi",
  proyek: "pengalaman proyek",
  kompetisi: "pengalaman kompetisi",
  kerja: "pengalaman kerja",
});

const MAJOR_STOPWORDS = new Set(["teknik", "ilmu", "program", "studi", "sarjana", "pendidikan", "jurusan", "sains"]);

export function classifyRelevanceScore(scorePercent) {
  if (scorePercent >= 80) return "Sangat Relevan";
  if (scorePercent >= 60) return "Relevan";
  if (scorePercent >= 40) return "Cukup Relevan";
  return "Relevansi Rendah";
}

function joinIndonesian(parts) {
  if (parts.length <= 1) return parts[0] || "";
  if (parts.length === 2) return `${parts[0]} dan ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, dan ${parts[parts.length - 1]}`;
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
  if (labels.experienceLabel && strong.has("experience")) parts.push(labels.experienceLabel);

  if (parts.length === 0) return "Direkomendasikan karena sesuai dengan profil akademik dan pengalaman kamu.";
  return `Direkomendasikan karena sesuai dengan ${joinIndonesian(parts.slice(0, 3))}.`;
}

const norm = (s) => String(s ?? "").toLowerCase().trim();
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const compileWholeTerm = (needle) => new RegExp(`(?:^|[^a-z0-9+#.])${escapeRegExp(needle)}(?:$|[^a-z0-9+#.])`);
const extractMajorWords = (s) => s.split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !MAJOR_STOPWORDS.has(w));

function containsWholeTerm(haystack, needle, precompiledRe = null) {
  if (!haystack || !needle || !haystack.includes(needle)) return false;
  return (precompiledRe ?? compileWholeTerm(needle)).test(haystack);
}

export function scaleSimilarity(similarity) {
  if (similarity === null || similarity === undefined || Number.isNaN(Number(similarity))) return null;
  return clamp01((Number(similarity) - SIMILARITY_FLOOR) / SIMILARITY_SPAN);
}

function blend(ruleRatio, vectorRatio) {
  if (vectorRatio === null) return ruleRatio;
  return clamp01(TAG_WEIGHT * ruleRatio + VECTOR_WEIGHT * vectorRatio);
}

export function skillMatches(tag, skill) {
  const t = norm(tag);
  const s = norm(skill);
  if (!t || !s) return false;
  if (t === s) return true;
  return containsWholeTerm(t, s) || containsWholeTerm(s, t);
}

export function majorMatches(userMajor, eligibleMajor) {
  const a = norm(userMajor);
  const b = norm(eligibleMajor);
  if (!a || !b) return false;
  if (a === b) return true;
  if (containsWholeTerm(a, b) || containsWholeTerm(b, a)) return true;
  const bw = new Set(extractMajorWords(b));
  return extractMajorWords(a).some((w) => bw.has(w));
}

export function userSkillNames(profile) {
  const fromProfile = (profile.skills || []).map((s) => norm(typeof s === "string" ? s : s?.name));
  return [...new Set([...fromProfile, ...(profile.cv_skills || []).map(norm)].filter(Boolean))];
}

function userSkillWeights(profile) {
  const map = new Map();
  for (const s of profile.skills || []) {
    const name = norm(typeof s === "string" ? s : s?.name);
    if (!name) continue;
    const weight = typeof s === "string" ? 1.0 : (SKILL_LEVEL_WEIGHTS[norm(s?.level)] ?? 1.0);
    map.set(name, Math.max(map.get(name) || 0, weight));
  }
  for (const raw of profile.cv_skills || []) {
    const name = norm(raw);
    if (!name) continue;
    map.set(name, Math.max(map.get(name) || 0, 1.0));
  }
  return [...map.entries()];
}

export function prepareProfileMatcher(profile = {}) {
  const p = profile || {};
  const interests = new Set(
    [...(p.interests || []), ...(p.cv_domains || [])].map(norm).filter((d) => d && d !== "umum"),
  );
  const skills = userSkillWeights(p).map(([name, weight]) => [name, weight, compileWholeTerm(name)]);
  const userLevel = norm(p.level);
  const major = norm(p.major);
  const majorRaw = p.major;
  const majorRe = major ? compileWholeTerm(major) : null;
  const majorWords = major ? new Set(extractMajorWords(major)) : new Set();
  const semester = Number(p.semester);
  const experienceKinds = new Set((p.experiences || []).map((e) => norm(e?.kind)).filter(Boolean));
  const hasExperience = experienceKinds.size > 0 || Boolean(norm(p.cv_summary));
  const preferredCategories = new Set((p.preferred_categories || []).map(norm).filter(Boolean));
  const prefWorkSystems = new Set((p.pref_work_systems || []).map(norm).filter(Boolean));
  const prefCompensation = new Set((p.pref_compensation || []).map(norm).filter(Boolean));
  const prefScope = new Set((p.pref_scope || []).map(norm).filter(Boolean));
  const prefLocations = (p.pref_locations || []).map(norm).filter(Boolean);
  const tagRegexCache = new Map();
  const scopeNasionalOnly = prefScope.has("nasional") && !prefScope.has("internasional");

  return {
    interests,
    skills,
    userLevel,
    major,
    majorRaw,
    majorRe,
    majorWords,
    semester: Number.isInteger(semester) && semester >= 1 ? semester : null,
    experienceKinds,
    hasExperience,
    preferredCategories,
    prefWorkSystems,
    prefCompensation,
    prefScope,
    prefLocations,
    scopeNasionalOnly,
    tagRegex(tag) {
      let re = tagRegexCache.get(tag);
      if (!re) {
        re = compileWholeTerm(tag);
        tagRegexCache.set(tag, re);
      }
      return re;
    },
  };
}

function interestMatch(matcher, opp, vector, domainLabels) {
  if (matcher.interests.size === 0) return { ratio: null };
  const domains = (opp.domains || []).map(norm).filter((d) => d && d !== "umum");
  if (domains.length === 0) return { ratio: vector };
  const hits = domains.filter((d) => matcher.interests.has(d));
  return {
    ratio: blend(Math.min(1, hits.length / Math.min(domains.length, 2)), vector),
    label: hits.length ? domainLabels[hits[0]] || hits[0] : undefined,
  };
}

function skillsMatch(matcher, opp, vector) {
  if (matcher.skills.length === 0) return { ratio: null };
  const tags = (opp.tags || []).map(norm).filter(Boolean);
  if (tags.length === 0) return { ratio: null };
  let weightedHits = 0;
  let firstHit;
  for (const tag of tags) {
    let bestWeight = 0;
    for (const [skillName, weight, skillRe] of matcher.skills) {
      if (weight <= bestWeight) continue;
      const matched =
        tag === skillName ||
        containsWholeTerm(tag, skillName, skillRe) ||
        (skillName.includes(tag) && matcher.tagRegex(tag).test(skillName));
      if (matched) bestWeight = weight;
    }
    if (bestWeight > 0) {
      weightedHits += bestWeight;
      if (!firstHit) firstHit = tag;
    }
  }
  return {
    ratio: blend(Math.min(1, weightedHits / Math.min(tags.length, 3)), vector),
    label: firstHit,
  };
}

function studyProgramMatch(matcher, opp) {
  const eligibleLevels = (opp.eligible_levels || []).map(norm).filter(Boolean);
  if (matcher.userLevel && eligibleLevels.length > 0 && !eligibleLevels.includes(matcher.userLevel)) {
    return { ratio: 0 };
  }
  if (!matcher.major) return { ratio: null };
  const majors = opp.eligible_majors || [];
  if (majors.length === 0 || opp.is_general) return { ratio: GENERAL_MAJOR_MATCH };
  const matched = majors.some((rawEligible) => {
    const eligible = norm(rawEligible);
    if (!eligible) return false;
    if (matcher.major === eligible) return true;
    if (containsWholeTerm(matcher.major, eligible) || containsWholeTerm(eligible, matcher.major, matcher.tagRegex(matcher.major))) {
      return true;
    }
    return extractMajorWords(eligible).some((w) => matcher.majorWords.has(w));
  });
  return { ratio: matched ? 1 : 0, label: matched ? matcher.majorRaw : undefined };
}

function semesterMatch(matcher, opp) {
  if (matcher.semester === null) return { ratio: null };
  const min = opp.min_semester ?? null;
  const max = opp.max_semester ?? null;
  if (min === null && max === null) return { ratio: null };
  const inRange = (min === null || matcher.semester >= min) && (max === null || matcher.semester <= max);
  return { ratio: inRange ? 1 : 0, label: inRange ? `semester ${matcher.semester} kamu` : undefined };
}

function experienceMatch(matcher, opp, vector) {
  if (!matcher.hasExperience) return { ratio: null };
  const expected = (opp.experience_expected || []).map(norm).filter(Boolean);
  if (expected.length === 0) return { ratio: null };
  const hits = expected.filter((k) => matcher.experienceKinds.has(k));
  return {
    ratio: blend(hits.length / expected.length, vector),
    label: hits.length ? EXPERIENCE_LABELS[hits[0]] || `pengalaman ${hits[0]}` : undefined,
  };
}

export function buildMatchVector(profile, opp, domainLabels = {}, { prepared = null } = {}) {
  const matcher = prepared ?? prepareProfileMatcher(profile);
  const vector = scaleSimilarity(opp.similarity);
  const interest = interestMatch(matcher, opp, vector, domainLabels);
  const skills = skillsMatch(matcher, opp, vector);
  const studyProgram = studyProgramMatch(matcher, opp);
  const semester = semesterMatch(matcher, opp);
  const experience = experienceMatch(matcher, opp, vector);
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
      experienceLabel: experience.label,
    },
  };
}

export function activityBoost(opp, savedDomainCounts = {}) {
  const hits = (opp.domains || [])
    .filter((d) => d !== "umum")
    .reduce((n, d) => n + Math.min(savedDomainCounts[d] || 0, 2), 0);
  return Math.min(MAX_ACTIVITY_BOOST, hits * 1.5);
}

export function preferenceBoost(profile, opp, { prepared = null } = {}) {
  const matcher = prepared ?? prepareProfileMatcher(profile);
  const has = (set, value) => Boolean(value) && set.has(norm(value));
  const categoryPoints = has(matcher.preferredCategories, opp.category) ? CATEGORY_PREFERENCE_BOOST : 0;
  let otherPoints = 0;
  if (has(matcher.prefWorkSystems, opp.work_system)) otherPoints += 1;
  if (has(matcher.prefCompensation, opp.compensation)) otherPoints += 1;
  if (has(matcher.prefScope, opp.scope)) otherPoints += 1;
  const location = norm(opp.location);
  if (location && matcher.prefLocations.some((l) => location.includes(l))) otherPoints += 1;
  return categoryPoints + Math.min(MAX_OTHER_PREFERENCE_BOOST, otherPoints);
}

export function scoreOpportunity(profile, opp, { domainLabels = {}, savedDomainCounts = {}, prepared = null } = {}) {
  const matcher = prepared ?? prepareProfileMatcher(profile);
  const { vector, labels } = buildMatchVector(profile, opp, domainLabels, { prepared: matcher });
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
  const preference = preferenceBoost(profile, opp, { prepared: matcher });
  const scopePenalty = matcher.scopeNasionalOnly && norm(opp.scope) === "internasional" ? SCOPE_MISMATCH_PENALTY : 0;
  const scorePercent = Math.max(
    0,
    Math.min(100, Number((result.value.scorePercent + activity + preference - scopePenalty).toFixed(1))),
  );
  return {
    ...result.value,
    scorePercent,
    baseScorePercent: result.value.scorePercent,
    activityBoost: activity,
    preferenceBoost: preference,
    category: classifyRelevanceScore(scorePercent),
  };
}
