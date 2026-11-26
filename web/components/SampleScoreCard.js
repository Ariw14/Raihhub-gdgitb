import { PARAMETER_LABELS } from "@/lib/constants.mjs";
import { PARAMETER_WEIGHTS } from "@/lib/domain/relevance.mjs";
import CategoryBadge from "./CategoryBadge";

/** Kartu peluang contoh + rincian 5 faktor dari hasil scoreOpportunity(). Tanpa hook: aman di RSC & client. */
export default function SampleScoreCard({ opportunity, match, rank, as: Tag = "article" }) {
  const factors = new Map((match.breakdown || []).map((b) => [b.key, b.ratio]));
  const score = match.scorePercent == null ? null : Math.round(match.scorePercent);

  return (
    <Tag className="rounded-outer border border-line bg-raised p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {rank && <span className="tabular text-xs font-semibold text-muted">#{rank}</span>}
            <CategoryBadge category={opportunity.category} />
          </div>
          <h3 className="mt-2 font-semibold">{opportunity.title}</h3>
          <p className="text-sm text-muted">{opportunity.organizer}</p>
        </div>
        <p className="tabular shrink-0 text-right">
          <span className="block text-2xl font-semibold text-accent">
            {score ?? "–"}
            {score != null && <span className="text-sm">%</span>}
          </span>
          <span className="text-xs text-muted">{match.category || "Belum bisa dihitung"}</span>
        </p>
      </div>

      <dl className="mt-4 grid gap-2">
        {Object.entries(PARAMETER_WEIGHTS).map(([key, weight]) => {
          const ratio = factors.get(key);
          const counted = ratio != null;
          return (
            <div key={key} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-xs">
              <dt className="text-muted">
                {PARAMETER_LABELS[key]} <span className="tabular">{Math.round(weight * 100)}%</span>
              </dt>
              <dd className="meter" aria-hidden="true">
                <span style={{ transform: `scaleX(${counted ? ratio : 0})` }} />
              </dd>
              <dd className="tabular text-right">{counted ? (
                  `${Math.round(ratio * 100)}%`
                ) : (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">tidak dihitung</span>
                  </>
                )}</dd>
            </div>
          );
        })}
      </dl>

      <p className="mt-4 text-sm">{match.rationale}</p>
      {match.preferenceBoost > 0 && (
        <p className="mt-1 text-xs text-muted">
          Termasuk <span className="tabular">+{match.preferenceBoost}</span> poin dari preferensi kategori.
        </p>
      )}
    </Tag>
  );
}
