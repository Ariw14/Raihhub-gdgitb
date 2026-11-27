// Harus sama dengan tabel `domains` (supabase/001_init.sql) dan DOMAINS di scraper/lib/extract.js
export const DOMAIN_LABELS = Object.freeze({
  it: "IT & Teknologi",
  data_ai: "Data & AI",
  bisnis: "Bisnis & Manajemen",
  ekonomi: "Ekonomi & Keuangan",
  hukum: "Hukum",
  kesehatan: "Kesehatan & Kedokteran",
  teknik: "Teknik & Rekayasa",
  sains: "Sains (MIPA)",
  desain: "Desain & Kreatif",
  sosial_humaniora: "Sosial & Humaniora",
  pendidikan: "Pendidikan",
  pertanian: "Pertanian & Lingkungan",
  komunikasi: "Komunikasi & Media",
  umum: "Umum / Semua Bidang",
});

export const INTEREST_OPTIONS = Object.entries(DOMAIN_LABELS)
  .filter(([slug]) => slug !== "umum")
  .map(([value, label]) => ({ value, label }));

export const CATEGORY_LABELS = Object.freeze({ beasiswa: "Beasiswa", magang: "Magang", lomba: "Kompetisi" });

export const LEVELS = ["D3", "D4", "S1", "S2", "S3"];

export const GOAL_OPTIONS = [
  "Pendanaan kuliah",
  "Pengalaman kerja",
  "Mengasah keahlian",
  "Prestasi & portofolio",
  "Memperluas jejaring",
];

export const SKILL_LEVELS = Object.freeze({ pemula: "Pemula", menengah: "Menengah", mahir: "Mahir" });

export const EXPERIENCE_KINDS = Object.freeze({
  organisasi: "Organisasi",
  proyek: "Proyek",
  kompetisi: "Kompetisi",
  kerja: "Kerja / Magang",
});

export const WORK_SYSTEM_LABELS = Object.freeze({ remote: "Remote", onsite: "On-site", hybrid: "Hybrid" });

export const LOMBA_WORK_SYSTEM_LABELS = Object.freeze({ remote: "Online", onsite: "Offline", hybrid: "Hybrid" });

export const MIXED_WORK_SYSTEM_LABELS = Object.freeze({
  remote: "Remote / Online",
  onsite: "On-site / Offline",
  hybrid: "Hybrid",
});

export const COMPENSATION_LABELS = Object.freeze({
  berbayar: "Magang berbayar",
  tidak_berbayar: "Tidak berbayar",
  pendanaan_penuh: "Pendanaan penuh",
  pendanaan_sebagian: "Pendanaan sebagian",
  hadiah: "Berhadiah",
});

export const CATEGORY_GOAL_OPTIONS = Object.freeze({
  beasiswa: ["Pendanaan kuliah", "Mengasah keahlian", "Memperluas jejaring"],
  magang: ["Pengalaman kerja", "Mengasah keahlian", "Prestasi & portofolio", "Memperluas jejaring"],
  lomba: ["Prestasi & portofolio", "Mengasah keahlian", "Memperluas jejaring"],
});

export const CATEGORY_WORK_SYSTEM_OPTIONS = Object.freeze({
  beasiswa: [],
  magang: ["remote", "onsite", "hybrid"],
  lomba: ["remote", "onsite", "hybrid"],
});

export const CATEGORY_COMPENSATION_OPTIONS = Object.freeze({
  beasiswa: ["pendanaan_penuh", "pendanaan_sebagian"],
  magang: ["berbayar", "tidak_berbayar"],
  lomba: ["hadiah"],
});

function unionForCategories(categories, map, order) {
  const active = Array.isArray(categories) ? categories : [];
  const allowed = new Set();
  for (const cat of active) {
    for (const item of map[cat] || []) allowed.add(item);
  }
  return order.filter((item) => allowed.has(item));
}

export function goalsForCategories(categories) {
  return unionForCategories(categories, CATEGORY_GOAL_OPTIONS, GOAL_OPTIONS);
}

export function workSystemsForCategories(categories) {
  return unionForCategories(categories, CATEGORY_WORK_SYSTEM_OPTIONS, Object.keys(WORK_SYSTEM_LABELS));
}

export function workSystemLabelsForCategories(categories) {
  const active = new Set(Array.isArray(categories) ? categories : []);
  const hasMagang = active.has("magang");
  const hasLomba = active.has("lomba");
  if (hasLomba && hasMagang) return MIXED_WORK_SYSTEM_LABELS;
  if (hasLomba) return LOMBA_WORK_SYSTEM_LABELS;
  return WORK_SYSTEM_LABELS;
}

export function compensationsForCategories(categories) {
  return unionForCategories(categories, CATEGORY_COMPENSATION_OPTIONS, Object.keys(COMPENSATION_LABELS));
}

export function pruneProfileByCategories(profile) {
  const categories = profile?.preferred_categories || [];
  const allowedGoals = new Set(goalsForCategories(categories));
  const allowedWorkSystems = new Set(workSystemsForCategories(categories));
  const allowedCompensations = new Set(compensationsForCategories(categories));
  return {
    ...profile,
    goals: (profile?.goals || []).filter((g) => allowedGoals.has(g)),
    pref_work_systems: (profile?.pref_work_systems || []).filter((w) => allowedWorkSystems.has(w)),
    pref_compensation: (profile?.pref_compensation || []).filter((c) => allowedCompensations.has(c)),
  };
}

export const SCOPE_LABELS = Object.freeze({ nasional: "Nasional", internasional: "Internasional" });
export const PROFILE_SCOPE_LABELS = Object.freeze({ nasional: "Nasional" });

export const STATUS_LABELS = Object.freeze({
  active: "Dibuka",
  closing_soon: "Segera tutup",
  expired: "Ditutup",
});

export const BOOKMARK_STATUS_LABELS = Object.freeze({
  ingin_dilamar: "Ingin dilamar",
  sudah_dilamar: "Sudah dilamar",
  favorit: "Favorit",
});

export const PARAMETER_LABELS = Object.freeze({
  interest: "Minat",
  skills: "Keahlian",
  studyProgram: "Program studi",
  semester: "Semester",
  experience: "Pengalaman",
});
