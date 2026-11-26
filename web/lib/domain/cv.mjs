export const MAX_CV_MB = 2;

export function normalizeCvSkills(skills) {
  return [...new Set(
    skills
      .filter((name) => typeof name === "string")
      .map((name) => name.replace(/\s+/g, " ").trim().toLowerCase().slice(0, 80).trim())
      .filter(Boolean),
  )].slice(0, 40);
}

export function cvFileError(file) {
  if (file.size > MAX_CV_MB * 1024 * 1024) return `Ukuran CV maksimal ${MAX_CV_MB} MB.`;
  if (file.type !== "application/pdf" && (file.type || !file.name.toLowerCase().endsWith(".pdf"))) {
    return "CV harus berformat PDF.";
  }
  return "";
}
