import { STATUS_LABELS } from "@/lib/constants.mjs";

const TONE = {
  active: { text: "text-ok", dot: "bg-dot-ok" },
  closing_soon: { text: "text-warn", dot: "bg-dot-warn" },
  expired: { text: "text-err", dot: "bg-err" },
};

/** Status tenggat: dot + teks (warna tidak berdiri sendiri). */
export default function StatusBadge({ status }) {
  const tone = TONE[status] || TONE.active;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone.text}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${tone.dot}`} />
      {STATUS_LABELS[status] || STATUS_LABELS.active}
    </span>
  );
}

const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

function toDate(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
  const date = toDate(value);
  return date ? dateFormat.format(date) : null;
}

export function formatShortDate(value) {
  const date = toDate(value);
  return date ? shortFormat.format(date) : null;
}
