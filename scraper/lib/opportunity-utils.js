export function todayInJakarta(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

export function escapeIlike(value) {
  return String(value ?? "").replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function normalizeComparable(value) {
  return String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function bareHost(urlOrHost) {
  try {
    const host = urlOrHost.includes("://") ? new URL(urlOrHost).host : String(urlOrHost);
    return host.replace(/^www\./i, "").toLowerCase();
  } catch {
    return String(urlOrHost ?? "").replace(/^www\./i, "").toLowerCase();
  }
}

export function isDuplicateOpportunity(candidate, existingRows) {
  if (!Array.isArray(existingRows) || existingRows.length === 0) return false;
  const candTitle = normalizeComparable(candidate?.title);
  const candCategory = normalizeComparable(candidate?.category);
  const candOrg = normalizeComparable(candidate?.organizer);
  if (!candTitle) return false;

  return existingRows.some((row) => {
    if (normalizeComparable(row?.title) !== candTitle) return false;
    if (candCategory && row?.category && normalizeComparable(row.category) !== candCategory) return false;
    const rowOrg = normalizeComparable(row?.organizer);
    if (candOrg && rowOrg) {
      return candOrg === rowOrg || candOrg.includes(rowOrg) || rowOrg.includes(candOrg);
    }
    return true;
  });
}

export function buildDiscoveryQueries(year = Number(todayInJakarta().slice(0, 4))) {
  return {
    lomba: [
      `pendaftaran lomba mahasiswa ${year} guidebook`,
      `open registration kompetisi nasional mahasiswa ${year}`,
      `call for paper lomba karya tulis ilmiah mahasiswa ${year} pendaftaran`,
      `hackathon mahasiswa ${year} daftar sekarang`,
    ],
    beasiswa: [
      `pendaftaran beasiswa S1 ${year} dibuka syarat`,
      `beasiswa mahasiswa aktif ${year} cara daftar`,
      `beasiswa LPDP ${year} pendaftaran`,
    ],
    magang: [
      `lowongan magang mahasiswa ${year} daftar`,
      `internship program mahasiswa Indonesia ${year} apply`,
      `magang bersertifikat ${year} pendaftaran`,
    ],
  };
}
