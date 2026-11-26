import { STATUS_LABELS } from "@/lib/constants.mjs";

const TONE = {
  active: "text-ok",
  closing_soon: "text-warn",
  expired: "text-err",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${TONE[status] || TONE.active}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status] || STATUS_LABELS.active}
    </span>
  );
}

const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function formatDate(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}
