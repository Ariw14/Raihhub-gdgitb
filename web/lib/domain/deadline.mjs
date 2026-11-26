/** Status tenggat (PRD §4.1.9 & §10.1, tanpa status verifikasi). */
export const CLOSING_SOON_DAYS = 7;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function todayInJakarta(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

export function daysUntil(deadline, today) {
  if (!DATE_RE.test(deadline ?? "") || !DATE_RE.test(today ?? "")) return null;
  return Math.round((Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

/** "active" | "closing_soon" | "expired". Tanpa deadline → "active" (tenggat tampil "tidak disebutkan"). */
export function deadlineStatus({ deadline, status }, today) {
  if (status === "expired") return "expired";
  const days = daysUntil(deadline, today);
  if (days === null) return "active";
  if (days < 0) return "expired";
  if (days <= CLOSING_SOON_DAYS) return "closing_soon";
  return "active";
}
