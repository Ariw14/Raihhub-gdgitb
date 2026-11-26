import Link from "next/link";
import { CATEGORY_LABELS } from "@/lib/constants.mjs";
import { daysUntil } from "@/lib/domain/deadline.mjs";
import StatusBadge, { formatDate } from "./StatusBadge";
import SaveButton from "./SaveButton";
import { CalendarIcon } from "./Icons";

export function DeadlineText({ opp, today }) {
  if (!opp.deadline) return <span className="text-muted">Tenggat tidak disebutkan</span>;
  const days = daysUntil(opp.deadline, today);
  const suffix = days === null || days < 0 ? "" : days === 0 ? " · hari ini" : ` · ${days} hari lagi`;
  return (
    <span>
      {formatDate(opp.deadline)}
      {suffix}
    </span>
  );
}

export function ScoreChip({ match }) {
  if (match?.scorePercent == null) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
      <span className="tabular">{Math.round(match.scorePercent)}%</span>
      {match.category}
    </span>
  );
}

export default function OpportunityCard({ opp, today, href, showScore = true, active = false, scroll = true }) {
  return (
    <article
      className={`group relative flex gap-3 border-b border-line px-1 py-4 transition-colors last:border-b-0 hover:bg-surface ${
        active ? "bg-accent-soft" : ""
      }`}
      aria-current={active ? "true" : undefined}
    >
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-semibold text-ink">{CATEGORY_LABELS[opp.category]}</span>
          <StatusBadge status={opp.deadlineStatus} />
          {showScore && <ScoreChip match={opp.match} />}
        </div>
        <h3 className="text-base font-semibold text-ink">
          <Link
            href={href}
            scroll={scroll}
            className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline"
          >
            {opp.title}
          </Link>
        </h3>
        {opp.organizer && <p className="text-sm text-muted">{opp.organizer}</p>}
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink">
          <CalendarIcon width={15} height={15} className="text-muted" />
          <DeadlineText opp={opp} today={today} />
        </p>
        {showScore && opp.match?.scorePercent != null && (
          <p className="mt-1 text-sm text-muted">{opp.match.rationale}</p>
        )}
      </div>
      <div className="relative z-10 shrink-0">
        <SaveButton opportunityId={opp.id} saved={opp.saved} compact />
      </div>
    </article>
  );
}
