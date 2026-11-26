import { err, ok } from "./result.mjs";
import {
  compensationsForCategories,
  goalsForCategories,
  workSystemsForCategories,
} from "../constants.mjs";

const LEVELS = ["D3", "D4", "S1", "S2", "S3"];
const CATEGORIES = ["beasiswa", "magang", "lomba"];
const SKILL_LEVELS = ["pemula", "menengah", "mahir"];
const EXPERIENCE_KINDS = ["organisasi", "proyek", "kompetisi", "kerja"];
const WORK_SYSTEMS = ["remote", "onsite", "hybrid"];
const COMPENSATIONS = ["berbayar", "tidak_berbayar", "pendanaan_penuh", "pendanaan_sebagian", "hadiah"];
const SCOPES = ["nasional", "internasional"];

const text = (v, max = 120) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (v) => (Array.isArray(v) ? v : []);
const allowed = (v, options) => [...new Set(list(v).filter((x) => options.includes(x)))];
const freeList = (v, max, len = 40) => [...new Set(list(v).map((x) => text(x, len)).filter(Boolean))].slice(0, max);

const parseStrictInt = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : NaN;
};

export function validateBasicProfile(input, { currentYear = new Date().getFullYear() } = {}) {
  const src = input && typeof input === "object" ? input : {};
  const maxEntryYear = currentYear + 1;

  const fullName = text(src.full_name, 80);
  const university = text(src.university, 120);
  const faculty = text(src.faculty, 120);
  const major = text(src.major, 80);
  const level = LEVELS.includes(src.level) ? src.level : "";
  const semester = parseStrictInt(src.semester);
  const entryYear = parseStrictInt(src.entry_year);

  const fieldErrors = {};
  const missing = [];

  if (!fullName) {
    fieldErrors.full_name = "Nama lengkap wajib diisi.";
    missing.push("nama lengkap");
  }
  if (!university) {
    fieldErrors.university = "Universitas wajib diisi.";
    missing.push("universitas");
  }
  if (!faculty) {
    fieldErrors.faculty = "Fakultas wajib diisi.";
    missing.push("fakultas");
  }
  if (!major) {
    fieldErrors.major = "Program studi wajib diisi.";
    missing.push("program studi");
  }
  if (!level) {
    fieldErrors.level = "Pilih jenjang pendidikan.";
    missing.push("jenjang");
  }
  if (semester === null || Number.isNaN(semester) || semester < 1 || semester > 14) {
    fieldErrors.semester = "Semester harus angka 1–14.";
    missing.push("semester (1–14)");
  }
  if (entryYear === null || Number.isNaN(entryYear) || entryYear < 1990 || entryYear > maxEntryYear) {
    fieldErrors.entry_year = `Tahun masuk harus antara 1990–${maxEntryYear}.`;
    missing.push("tahun masuk");
  }

  return {
    valid: missing.length === 0,
    fieldErrors,
    missing,
    normalized: {
      full_name: fullName,
      university,
      faculty,
      major,
      level,
      semester,
      entry_year: entryYear,
    },
  };
}

export function validateInterestsProfile(input, { allowedInterests = null } = {}) {
  const src = input && typeof input === "object" ? input : {};
  const hasAllowedInterests = Array.isArray(allowedInterests) && allowedInterests.length > 0;
  const interests = hasAllowedInterests
    ? allowed(src.interests, allowedInterests)
    : freeList(src.interests, 20, 40);
  const preferredCategories = allowed(src.preferred_categories, CATEGORIES);
  const allowedGoals = preferredCategories.length > 0 ? goalsForCategories(preferredCategories) : [];
  const goals =
    preferredCategories.length > 0
      ? allowed(freeList(src.goals, 8, 60), allowedGoals)
      : freeList(src.goals, 8, 60);

  const fieldErrors = {};
  const missing = [];

  if (interests.length === 0) {
    fieldErrors.interests = "Pilih minimal satu bidang yang diminati.";
    missing.push("bidang yang diminati");
  }
  if (preferredCategories.length === 0) {
    fieldErrors.preferred_categories = "Pilih minimal satu kategori peluang.";
    missing.push("kategori peluang");
  }
  if (goals.length === 0) {
    fieldErrors.goals =
      preferredCategories.length === 0
        ? "Pilih kategori peluang terlebih dahulu, lalu pilih tujuan pengembangan diri."
        : "Pilih minimal satu tujuan pengembangan diri sesuai kategori yang diminati.";
    missing.push("tujuan pengembangan diri");
  }

  return {
    valid: missing.length === 0,
    fieldErrors,
    missing,
    normalized: {
      interests,
      goals,
      preferred_categories: preferredCategories,
    },
  };
}

export function validatePreferencesProfile(input, { preferredCategories = null } = {}) {
  const src = input && typeof input === "object" ? input : {};
  const categories = Array.isArray(preferredCategories)
    ? allowed(preferredCategories, CATEGORIES)
    : allowed(src.preferred_categories, CATEGORIES);
  const hasCategories = categories.length > 0;

  const allowedWorkSystems = hasCategories ? workSystemsForCategories(categories) : WORK_SYSTEMS;
  const allowedCompensations = hasCategories ? compensationsForCategories(categories) : COMPENSATIONS;

  const prefWorkSystems = allowed(src.pref_work_systems, allowedWorkSystems);
  const prefCompensation = allowed(src.pref_compensation, allowedCompensations);
  const prefScope = allowed(src.pref_scope, SCOPES);

  const fieldErrors = {};
  const missing = [];

  if (allowedWorkSystems.length > 0 && prefWorkSystems.length === 0) {
    fieldErrors.pref_work_systems = "Pilih minimal satu sistem pelaksanaan.";
    missing.push("sistem pelaksanaan");
  }
  if (allowedCompensations.length > 0 && prefCompensation.length === 0) {
    fieldErrors.pref_compensation = "Pilih minimal satu jenis kompensasi.";
    missing.push("jenis kompensasi");
  }
  if (prefScope.length === 0) {
    fieldErrors.pref_scope = "Pilih minimal satu cakupan peluang.";
    missing.push("cakupan");
  }

  return {
    valid: missing.length === 0,
    fieldErrors,
    missing,
    normalized: {
      pref_work_systems: prefWorkSystems,
      pref_compensation: prefCompensation,
      pref_scope: prefScope,
    },
  };
}

export function normalizeProfileInput(input, { allowedInterests = null, currentYear = new Date().getFullYear() } = {}) {
  if (!input || typeof input !== "object") return err("INVALID_PROFILE", "Data profil tidak terbaca");

  const basic = validateBasicProfile(input, { currentYear });
  const interestsCheck = validateInterestsProfile(input, { allowedInterests });
  const preferencesCheck = validatePreferencesProfile(input, {
    preferredCategories: interestsCheck.normalized.preferred_categories,
  });
  const missing = [...basic.missing, ...interestsCheck.missing, ...preferencesCheck.missing];
  const fieldErrors = { ...basic.fieldErrors, ...interestsCheck.fieldErrors, ...preferencesCheck.fieldErrors };

  if (missing.length > 0) {
    return err("MISSING_FIELDS", `Lengkapi: ${missing.join(", ")}.`, {
      missing,
      fieldErrors,
    });
  }

  const skills = [];
  const seenSkills = new Set();
  for (const s of list(input.skills)) {
    const name = text(s?.name, 40).toLowerCase();
    if (!name || seenSkills.has(name)) continue;
    seenSkills.add(name);
    skills.push({ name, level: SKILL_LEVELS.includes(s?.level) ? s.level : "pemula" });
  }

  const experiences = list(input.experiences)
    .map((e) => ({
      kind: EXPERIENCE_KINDS.includes(e?.kind) ? e.kind : "",
      title: text(e?.title, 100),
      description: text(e?.description, 400),
    }))
    .filter((e) => e.kind && e.title)
    .slice(0, 20);

  return ok({
    ...basic.normalized,
    ...interestsCheck.normalized,
    ...preferencesCheck.normalized,
    skills: skills.slice(0, 40),
    experiences,
    pref_locations: freeList(input.pref_locations, 8),
  });
}
