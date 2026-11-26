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

export const COMPENSATION_LABELS = Object.freeze({
  berbayar: "Magang berbayar",
  tidak_berbayar: "Tidak berbayar",
  pendanaan_penuh: "Pendanaan penuh",
  pendanaan_sebagian: "Pendanaan sebagian",
  hadiah: "Berhadiah",
});

export const SCOPE_LABELS = Object.freeze({ nasional: "Nasional", internasional: "Internasional" });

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
