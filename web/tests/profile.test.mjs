import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeProfileInput,
  validateBasicProfile,
  validateInterestsProfile,
  validatePreferencesProfile,
} from "../lib/domain/profile.mjs";
import {
  compensationsForCategories,
  goalsForCategories,
  pruneProfileByCategories,
  workSystemLabelsForCategories,
  workSystemsForCategories,
} from "../lib/constants.mjs";

const VALID_ACADEMIC = {
  full_name: "Ahnap Ramadhan",
  university: "Institut Teknologi Bandung",
  faculty: "STEI",
  major: "Teknik Informatika",
  level: "S1",
  semester: "4",
  entry_year: "2024",
};

const VALID_INTERESTS = {
  interests: ["it"],
  goals: ["Pengalaman kerja"],
  preferred_categories: ["magang"],
};

const VALID_PREFERENCES = {
  pref_work_systems: ["remote"],
  pref_compensation: ["berbayar"],
  pref_scope: ["nasional"],
};

test("validateBasicProfile mewajibkan seluruh 7 field profil akademik (Opsi 2)", () => {
  const empty = validateBasicProfile({}, { currentYear: 2026 });
  assert.equal(empty.valid, false);
  assert.deepEqual(Object.keys(empty.fieldErrors).sort(), [
    "entry_year",
    "faculty",
    "full_name",
    "level",
    "major",
    "semester",
    "university",
  ]);

  const missingSome = validateBasicProfile(
    { full_name: "Budi", major: "Informatika", level: "S1", semester: 3 },
    { currentYear: 2026 },
  );
  assert.equal(missingSome.valid, false);
  assert.ok(missingSome.fieldErrors.university);
  assert.ok(missingSome.fieldErrors.faculty);
  assert.ok(missingSome.fieldErrors.entry_year);
});

test("validateInterestsProfile mewajibkan bidang diminati, tujuan, dan kategori peluang", () => {
  const empty = validateInterestsProfile({}, { allowedInterests: ["it", "data_ai"] });
  assert.equal(empty.valid, false);
  assert.deepEqual(Object.keys(empty.fieldErrors).sort(), ["goals", "interests", "preferred_categories"]);

  const okCheck = validateInterestsProfile(VALID_INTERESTS, { allowedInterests: ["it", "data_ai"] });
  assert.equal(okCheck.valid, true);
});

test("validatePreferencesProfile mewajibkan sistem pelaksanaan, jenis kompensasi, dan cakupan", () => {
  const empty = validatePreferencesProfile({});
  assert.equal(empty.valid, false);
  assert.deepEqual(Object.keys(empty.fieldErrors).sort(), [
    "pref_compensation",
    "pref_scope",
    "pref_work_systems",
  ]);

  const okCheck = validatePreferencesProfile(VALID_PREFERENCES);
  assert.equal(okCheck.valid, true);

  const intlOnly = validatePreferencesProfile({
    pref_work_systems: ["remote"],
    pref_compensation: ["berbayar"],
    pref_scope: ["internasional"],
  });
  assert.equal(intlOnly.valid, false);
  assert.ok(intlOnly.fieldErrors.pref_scope);
});

test("validateBasicProfile menolak semester dan tahun masuk di luar rentang valid", () => {
  const badRange = validateBasicProfile(
    { ...VALID_ACADEMIC, semester: "15", entry_year: "2030" },
    { currentYear: 2026 },
  );
  assert.equal(badRange.valid, false);
  assert.ok(badRange.fieldErrors.semester);
  assert.ok(badRange.fieldErrors.entry_year);

  const nonInteger = validateBasicProfile(
    { ...VALID_ACADEMIC, semester: "2.5", entry_year: "1989" },
    { currentYear: 2026 },
  );
  assert.equal(nonInteger.valid, false);
  assert.ok(nonInteger.fieldErrors.semester);
  assert.ok(nonInteger.fieldErrors.entry_year);
});

test("normalizeProfileInput menerima profil akademik, minat, & preferensi lengkap dengan field opsional kosong", () => {
  const res = normalizeProfileInput(
    { ...VALID_ACADEMIC, ...VALID_INTERESTS, ...VALID_PREFERENCES },
    {
      allowedInterests: ["it", "data_ai"],
      currentYear: 2026,
    },
  );
  assert.equal(res.ok, true);
  assert.equal(res.value.full_name, "Ahnap Ramadhan");
  assert.equal(res.value.university, "Institut Teknologi Bandung");
  assert.equal(res.value.faculty, "STEI");
  assert.equal(res.value.semester, 4);
  assert.equal(res.value.entry_year, 2024);
  assert.deepEqual(res.value.interests, ["it"]);
  assert.deepEqual(res.value.goals, ["Pengalaman kerja"]);
  assert.deepEqual(res.value.preferred_categories, ["magang"]);
  assert.deepEqual(res.value.skills, []);
  assert.deepEqual(res.value.experiences, []);
});

test("normalizeProfileInput melakukan deduplikasi skill, filter interest, dan mengembalikan fieldErrors saat gagal", () => {
  const okRes = normalizeProfileInput(
    {
      ...VALID_ACADEMIC,
      ...VALID_INTERESTS,
      ...VALID_PREFERENCES,
      interests: ["it", "invalid_slug", "it"],
      skills: [
        { name: "  Python ", level: "mahir" },
        { name: "python", level: "pemula" },
        { name: "", level: "pemula" },
      ],
      experiences: [
        { kind: "organisasi", title: "HMIF", description: "Divisi teknologi" },
        { kind: "invalid", title: "Abaikan", description: "" },
        { kind: "proyek", title: "   ", description: "" },
      ],
    },
    { allowedInterests: ["it", "data_ai"], currentYear: 2026 },
  );
  assert.equal(okRes.ok, true);
  assert.deepEqual(okRes.value.interests, ["it"]);
  assert.deepEqual(okRes.value.skills, [{ name: "python", level: "mahir" }]);
  assert.deepEqual(okRes.value.experiences, [{ kind: "organisasi", title: "HMIF", description: "Divisi teknologi" }]);

  const errRes = normalizeProfileInput({ ...VALID_ACADEMIC, university: "   " }, { currentYear: 2026 });
  assert.equal(errRes.ok, false);
  assert.equal(errRes.error.code, "MISSING_FIELDS");
  assert.ok(errRes.error.details.fieldErrors.university);
  assert.ok(errRes.error.details.fieldErrors.interests);
});

test("normalizeProfileInput tetap menerima interests valid ketika allowedInterests tidak dikirim", () => {
  const res = normalizeProfileInput(
    { ...VALID_ACADEMIC, ...VALID_INTERESTS, ...VALID_PREFERENCES },
    { currentYear: 2026 },
  );
  assert.equal(res.ok, true);
  assert.deepEqual(res.value.interests, ["it"]);
});

test("opsi tujuan, sistem pelaksanaan, dan kompensasi menyesuaikan kategori peluang yang diminati", () => {
  assert.deepEqual(workSystemsForCategories(["beasiswa"]), []);
  assert.deepEqual(compensationsForCategories(["beasiswa"]), ["pendanaan_penuh", "pendanaan_sebagian"]);
  assert.deepEqual(compensationsForCategories(["lomba"]), ["hadiah"]);
  assert.equal(workSystemLabelsForCategories(["lomba"]).remote, "Online");
  assert.equal(workSystemLabelsForCategories(["magang", "lomba"]).remote, "Remote / Online");
  assert.ok(!goalsForCategories(["lomba"]).includes("Pengalaman kerja"));
  assert.ok(goalsForCategories(["lomba"]).includes("Prestasi & portofolio"));

  const beasiswaOk = normalizeProfileInput(
    {
      ...VALID_ACADEMIC,
      interests: ["it"],
      preferred_categories: ["beasiswa"],
      goals: ["Pendanaan kuliah"],
      pref_work_systems: [],
      pref_compensation: ["pendanaan_penuh"],
      pref_scope: ["nasional"],
    },
    { allowedInterests: ["it"], currentYear: 2026 },
  );
  assert.equal(beasiswaOk.ok, true);
  assert.deepEqual(beasiswaOk.value.pref_work_systems, []);

  const lombaInvalidGoalAndComp = normalizeProfileInput(
    {
      ...VALID_ACADEMIC,
      interests: ["it"],
      preferred_categories: ["lomba"],
      goals: ["Pengalaman kerja"],
      pref_work_systems: ["remote"],
      pref_compensation: ["berbayar"],
      pref_scope: ["nasional"],
    },
    { allowedInterests: ["it"], currentYear: 2026 },
  );
  assert.equal(lombaInvalidGoalAndComp.ok, false);
  assert.ok(lombaInvalidGoalAndComp.error.details.fieldErrors.goals);
  assert.ok(lombaInvalidGoalAndComp.error.details.fieldErrors.pref_compensation);

  const pruned = pruneProfileByCategories({
    preferred_categories: ["lomba"],
    goals: ["Pengalaman kerja", "Prestasi & portofolio"],
    pref_work_systems: ["remote"],
    pref_compensation: ["berbayar", "hadiah"],
  });
  assert.deepEqual(pruned.goals, ["Prestasi & portofolio"]);
  assert.deepEqual(pruned.pref_work_systems, ["remote"]);
  assert.deepEqual(pruned.pref_compensation, ["hadiah"]);
});
