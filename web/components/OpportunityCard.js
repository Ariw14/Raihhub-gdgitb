import Link from "next/link";
import { COMPENSATION_LABELS, SCOPE_LABELS, WORK_SYSTEM_LABELS } from "@/lib/constants.mjs";
import { daysUntil } from "@/lib/domain/deadline.mjs";
import CategoryBadge from "./CategoryBadge";
import { CompareToggle } from "./Compare";
import StatusBadge, { formatDate } from "./StatusBadge";
import SaveButton from "./SaveButton";
import { ArrowRightIcon, CalendarIcon, GraduationIcon, PinIcon, WalletIcon } from "./Icons";

export function DeadlineText({ opp, today }) {
  if (!opp.deadline) return <span className="text-muted">Tenggat tidak disebutkan</span>;
  const days = daysUntil(opp.deadline, today);
  const urgent = days !== null && days >= 0 && days <= 7;
  const suffix = days === null || days < 0 ? "" : days === 0 ? " · hari ini" : ` · ${days} hari lagi`;
  return (
    <span className={urgent ? "font-semibold text-warn" : undefined}>
      {formatDate(opp.deadline)}
      {suffix}
    </span>
  );
}

export function placeText(opp) {
  return [opp.location, SCOPE_LABELS[opp.scope], WORK_SYSTEM_LABELS[opp.work_system]].filter(Boolean).join(" · ") || null;
}

export function levelText(opp) {
  if (!Array.isArray(opp.eligible_levels)) return null; // migrasi 007 belum aktif
  return opp.eligible_levels.length ? opp.eligible_levels.join(", ") : "Semua jenjang";
}

export function ScoreFigure({ match, size = "md" }) {
  if (match?.scorePercent == null) return null;
  return (
    <div className="shrink-0 text-right">
      <p className={`tabular font-semibold leading-none text-accent ${size === "lg" ? "text-4xl" : "text-xl"}`}>
        {Math.round(match.scorePercent)}
        <span className="text-[0.6em]">%</span>
      </p>
      <p className="mt-1 text-xs text-muted">{match.category}</p>
    </div>
  );
}

/** Kartu peluang: info ringkas + aksi (Simpan, Bandingkan, Lihat detail). */
export default function OpportunityCard({ opp, today, href, showScore = true, active = false, scroll = true }) {
  const place = placeText(opp);
  const levels = levelText(opp);
  const facts = [
    { Icon: CalendarIcon, node: <DeadlineText opp={opp} today={today} />, key: "deadline" },
    place && { Icon: PinIcon, node: place, key: "place" },
    opp.compensation && { Icon: WalletIcon, node: COMPENSATION_LABELS[opp.compensation], key: "comp" },
    levels && { Icon: GraduationIcon, node: levels, key: "level" },
  ].filter(Boolean);

  return (
    <article
      aria-current={active ? "true" : undefined}
      className={`card-virtual group relative flex w-full min-w-0 flex-col gap-3 rounded-outer border bg-raised p-3.5 transition-colors has-[a[data-primary]:focus-visible]:outline-2 has-[a[data-primary]:focus-visible]:outline-focus sm:p-5 ${
        active ? "border-accent ring-1 ring-accent" : "border-line hover:border-line-strong"
      }`}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <CategoryBadge category={opp.category} />
            <StatusBadge status={opp.deadlineStatus} />
          </div>
          <h3 className="break-words text-[0.9375rem] font-semibold leading-snug text-ink sm:text-base">
            <Link
              href={href}
              scroll={scroll}
              data-primary
              className="after:absolute after:inset-0 after:rounded-outer focus-visible:outline-none group-hover:text-accent"
            >
              {opp.title}
            </Link>
          </h3>
          {opp.organizer && <p className="mt-0.5 truncate text-sm text-muted">{opp.organizer}</p>}
        </div>
        {showScore && <ScoreFigure match={opp.match} />}
      </div>

      <ul className="flex min-w-0 flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted sm:text-sm">
        {facts.map(({ Icon, node, key }) => (
          <li key={key} className="flex max-w-full min-w-0 items-center gap-1.5">
            <Icon width={15} height={15} className="shrink-0" />
            <span className="truncate">{node}</span>
          </li>
        ))}
      </ul>

      {showScore && opp.match?.scorePercent != null && opp.match.rationale && (
        <p className="line-clamp-2 text-sm text-muted">{opp.match.rationale}</p>
      )}

      <div className="relative z-10 flex flex-wrap items-center gap-1.5 border-t border-line pt-3 sm:gap-2">
        <SaveButton opportunityId={opp.id} saved={opp.saved} />
        <CompareToggle id={opp.id} />
        <Link
          href={href}
          scroll={scroll}
          className="btn btn-quiet ml-auto min-h-9 px-2 text-xs text-accent sm:min-h-tap sm:px-3 sm:text-sm"
        >
          Lihat detail
          <ArrowRightIcon width={14} height={14} className="sm:size-4" />
        </Link>
      </div>
    </article>
  );
}
