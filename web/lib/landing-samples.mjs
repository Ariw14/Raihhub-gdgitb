// Contoh ilustrasi untuk landing page (bukan lowongan nyata). Bentuk field mengikuti baris
// `dashboard_feed` agar bisa dinilai oleh scoreOpportunity() yang sama dengan dashboard.

export const SAMPLE_OPPORTUNITIES = Object.freeze([
  {
    id: "contoh-magang",
    category: "magang",
    title: "Magang Analis Data",
    organizer: "Contoh perusahaan teknologi",
    domains: ["data_ai", "it"],
    tags: ["python", "sql", "analisis data", "excel"],
    eligible_majors: ["Teknik Informatika", "Statistika", "Sistem Informasi"],
    is_general: false,
    min_semester: 5,
    max_semester: 8,
    experience_expected: ["proyek"],
    work_system: "hybrid",
    compensation: "berbayar",
    scope: "nasional",
    location: "Jakarta",
  },
  {
    id: "contoh-beasiswa",
    category: "beasiswa",
    title: "Beasiswa Prestasi Akademik",
    organizer: "Contoh yayasan pendidikan",
    domains: ["umum"],
    tags: ["kepemimpinan", "public speaking"],
    eligible_majors: [],
    is_general: true,
    min_semester: 2,
    max_semester: 6,
    experience_expected: ["organisasi"],
    compensation: "pendanaan_penuh",
    scope: "nasional",
    location: "Online",
  },
  {
    id: "contoh-lomba",
    category: "lomba",
    title: "Kompetisi Desain UI/UX",
    organizer: "Contoh himpunan mahasiswa",
    domains: ["desain", "it"],
    tags: ["figma", "ui/ux", "prototyping"],
    eligible_majors: [],
    is_general: true,
    min_semester: 1,
    max_semester: 8,
    experience_expected: ["kompetisi", "proyek"],
    work_system: "remote",
    compensation: "hadiah",
    scope: "nasional",
    location: "Online",
  },
]);

export const SIMULATOR_OPTIONS = Object.freeze({
  majors: ["Teknik Informatika", "Statistika", "Manajemen", "Desain Komunikasi Visual"],
  semesters: [2, 4, 6, 8],
  interests: ["it", "data_ai", "bisnis", "desain"],
  skills: ["python", "sql", "excel", "figma", "public speaking"],
  categories: ["magang", "beasiswa", "lomba"],
});

export const DEFAULT_SAMPLE_PROFILE = Object.freeze({
  major: "Teknik Informatika",
  level: "S1",
  semester: 6,
  interests: ["data_ai", "it"],
  skills: ["python", "sql"],
  preferred_categories: ["magang"],
});
