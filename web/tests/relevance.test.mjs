import test from "node:test";
import assert from "node:assert/strict";
import {
  activityBoost,
  buildMatchVector,
  majorMatches,
  preferenceBoost,
  prepareProfileMatcher,
  classifyRelevanceScore,
  computeRelevance,
  scaleSimilarity,
  scoreOpportunity,
  skillMatches,
} from "../lib/domain/relevance.mjs";

test("PRD §6.4: contoh magang Backend Developer menghasilkan 94,5% Sangat Relevan", () => {
  const result = computeRelevance(
    { interest: 1.0, skills: 0.9, studyProgram: 1.0, semester: 1.0, experience: 0.8 },
    { skillLabel: "Laravel", interestLabel: "Backend Development" },
  );
  assert.equal(result.ok, true);
  assert.equal(result.value.scorePercent, 94.5);
  assert.equal(result.value.category, "Sangat Relevan");
  assert.equal(result.value.isEligibilityGuarantee, false);
  assert.equal(
    result.value.rationale,
    "Direkomendasikan karena sesuai dengan keahlian Laravel dan minat Backend Development.",
  );
});

test("PRD §6.4: parameter tanpa data dinormalisasi, bukan dihitung nol", () => {
  const result = computeRelevance({ interest: 1, skills: 1, studyProgram: null, semester: undefined, experience: null });
  assert.equal(result.ok, true);
  assert.equal(result.value.scorePercent, 100);
  assert.equal(result.value.normalizedFromWeight, 0.5);
});

test("computeRelevance menolak nilai di luar 0..1 dan vektor kosong", () => {
  assert.equal(computeRelevance({ interest: 1.2 }).error.code, "OUT_OF_RANGE_SCORE");
  assert.equal(computeRelevance({}).error.code, "EMPTY_PARAMETERS");
  assert.equal(computeRelevance(null).error.code, "INVALID_MATCH_VECTOR");
});

test("PRD §6.5: batas kategori skor", () => {
  assert.equal(classifyRelevanceScore(80), "Sangat Relevan");
  assert.equal(classifyRelevanceScore(79.9), "Relevan");
  assert.equal(classifyRelevanceScore(40), "Cukup Relevan");
  assert.equal(classifyRelevanceScore(39.9), "Relevansi Rendah");
});

test("scaleSimilarity memetakan cosine Gemini ke 0..1", () => {
  assert.equal(scaleSimilarity(null), null);
  assert.equal(scaleSimilarity(0.5), 0);
  assert.equal(scaleSimilarity(0.8), 1);
  assert.equal(scaleSimilarity(0.675), 0.5);
});

const student = {
  major: "Teknik Informatika",
  semester: 1,
  interests: ["it", "data_ai"],
  skills: [{ name: "Python", level: "menengah" }],
  cv_skills: ["laravel"],
  experiences: [{ kind: "proyek", title: "Aplikasi web" }],
};

test("buildMatchVector: prodi & semester memakai aturan, sisanya tag tanpa embedding", () => {
  const opp = {
    domains: ["it"],
    tags: ["laravel", "backend", "php"],
    eligible_majors: ["Informatika", "Sistem Informasi"],
    is_general: false,
    min_semester: 1,
    max_semester: 4,
    experience_expected: ["proyek"],
    similarity: null,
  };
  const { vector, labels } = buildMatchVector(student, opp, { it: "IT & Teknologi" });
  assert.deepEqual(vector, { interest: 1, skills: 1 / 3, studyProgram: 1, semester: 1, experience: 1 });
  assert.equal(labels.interestLabel, "IT & Teknologi");
  assert.equal(labels.skillLabel, "laravel");
  assert.equal(labels.studyProgramLabel, "Teknik Informatika");
});

test("buildMatchVector: semester di luar rentang = 0, rentang tidak disebut = null", () => {
  const outOfRange = buildMatchVector(student, { min_semester: 5, max_semester: 8 });
  assert.equal(outOfRange.vector.semester, 0);
  const unknown = buildMatchVector(student, {});
  assert.equal(unknown.vector.semester, null);
});

test("abstrak §5: mahasiswa baru dengan profil kosong tidak dihukum", () => {
  const newcomer = { major: "Akuntansi", semester: 1, interests: [], skills: [], experiences: [] };
  const opp = { domains: ["ekonomi"], tags: ["akuntansi"], eligible_majors: [], is_general: true, min_semester: 1 };
  const result = scoreOpportunity(newcomer, opp);
  // hanya prodi (umum = 0.7) dan semester (1) yang aktif → (0.7*0.2 + 1*0.15) / 0.35
  assert.equal(result.scorePercent, 82.9);
  assert.equal(result.isEligibilityGuarantee, false);
});

test("scoreOpportunity tanpa data apa pun meminta profil dilengkapi", () => {
  const result = scoreOpportunity({}, { domains: ["it"] });
  assert.equal(result.scorePercent, null);
  assert.match(result.rationale, /Lengkapi profil/);
});

test("PRD §6.7: aktivitas simpan memberi dorongan kecil dan dibatasi", () => {
  assert.equal(activityBoost({ domains: ["it"] }, {}), 0);
  assert.equal(activityBoost({ domains: ["it"] }, { it: 1 }), 1.5);
  assert.equal(activityBoost({ domains: ["it", "data_ai", "desain"] }, { it: 9, data_ai: 9, desain: 9 }), 5);
  assert.equal(activityBoost({ domains: ["umum"] }, { umum: 9 }), 0);

  const opp = { domains: ["it"], tags: ["python"], similarity: null };
  const plain = scoreOpportunity(student, opp);
  const boosted = scoreOpportunity(student, opp, { savedDomainCounts: { it: 2 } });
  assert.equal(boosted.scorePercent, Math.min(100, plain.scorePercent + 3));
});

test("Preferensi memberi bonus kategori (+8) + preferensi lain (maks +3) tanpa menyaring", () => {
  const profile = {
    preferred_categories: ["magang"],
    pref_work_systems: ["remote"],
    pref_compensation: ["berbayar"],
    pref_scope: ["nasional"],
    pref_locations: ["Bandung"],
  };
  assert.equal(preferenceBoost(profile, { category: "beasiswa" }), 0);
  assert.equal(preferenceBoost(profile, { category: "beasiswa", scope: "nasional" }), 1);
  assert.equal(preferenceBoost(profile, { category: "magang" }), 8);
  assert.equal(preferenceBoost(profile, { category: "magang", work_system: "remote", location: "Kota Bandung" }), 10);
  assert.equal(
    preferenceBoost(profile, {
      category: "magang",
      work_system: "remote",
      compensation: "berbayar",
      scope: "nasional",
      location: "Kota Bandung",
    }),
    11,
  );
  assert.equal(preferenceBoost({}, { category: "magang" }), 0);
});

test("skillMatches & majorMatches memakai token boundary (dukung C/R, cegah false positive)", () => {
  assert.equal(skillMatches("c", "c"), true);
  assert.equal(skillMatches("r", "r"), true);
  assert.equal(skillMatches("c/c++", "c"), true);
  assert.equal(skillMatches("css", "c"), false);
  assert.equal(skillMatches("javascript", "java"), false);
  assert.equal(skillMatches("nosql", "sql"), false);
  assert.equal(skillMatches("digital marketing", "git"), false);
  assert.equal(skillMatches("react native", "react"), true);

  assert.equal(majorMatches("Statistika", "TI"), false);
  assert.equal(majorMatches("Pertanian", "TI"), false);
  assert.equal(majorMatches("Teknik Informatika", "Informatika"), true);
  assert.equal(majorMatches("TI", "TI"), true);
});

test("eligible_levels, cv_domains, skill level, dan tidak triple-count embedding", () => {
  const d3Student = {
    level: "D3",
    major: "Teknik Informatika",
    semester: 4,
    interests: ["it"],
    cv_domains: ["data_ai"],
    skills: [{ name: "python", level: "pemula" }],
    experiences: [{ kind: "proyek", title: "Web app" }],
  };
  const s2Opp = {
    domains: ["data_ai"],
    tags: ["python"],
    eligible_levels: ["S2", "S3"],
    eligible_majors: ["Informatika"],
    is_general: false,
    experience_expected: [],
    similarity: 0.8,
  };
  const { vector } = buildMatchVector(d3Student, s2Opp, { data_ai: "Data & AI" });
  assert.equal(vector.studyProgram, 0);
  assert.equal(vector.interest, 1);
  assert.equal(vector.experience, null);

  const mahirStudent = { ...d3Student, level: "S1", skills: [{ name: "python", level: "mahir" }] };
  const s1Opp = { domains: ["it"], tags: ["python"], eligible_levels: ["S1"], similarity: null };
  const pemulaScore = buildMatchVector({ ...d3Student, level: "S1" }, s1Opp).vector.skills;
  const mahirScore = buildMatchVector(mahirStudent, s1Opp).vector.skills;
  assert.ok(mahirScore > pemulaScore);
});

test("buildRationale memakai tata bahasa Indonesia natural untuk 3 alasan", () => {
  const res = computeRelevance(
    { interest: 1, skills: 1, studyProgram: 1, semester: null, experience: null },
    { skillLabel: "Python", interestLabel: "Data & AI", studyProgramLabel: "Informatika" },
  );
  assert.equal(
    res.value.rationale,
    "Direkomendasikan karena sesuai dengan keahlian Python, minat Data & AI, dan program studi Informatika.",
  );
});

test("prepareProfileMatcher identik dan menurunkan skor peluang internasional saat pref_scope nasional", () => {
  const nasionalProfile = { ...student, pref_scope: ["nasional"], preferred_categories: ["beasiswa"] };
  const prepared = prepareProfileMatcher(nasionalProfile);
  const natOpp = { category: "beasiswa", domains: ["it"], tags: ["python"], scope: "nasional", similarity: null };
  const intlOpp = { ...natOpp, scope: "internasional" };

  const direct = scoreOpportunity(nasionalProfile, natOpp);
  const cached = scoreOpportunity(nasionalProfile, natOpp, { prepared });
  assert.equal(cached.scorePercent, direct.scorePercent);

  const intl = scoreOpportunity(nasionalProfile, intlOpp, { prepared });
  assert.ok(cached.scorePercent > intl.scorePercent);
});
