import {
  CATEGORY_LABELS,
  COMPENSATION_LABELS,
  DOMAIN_LABELS,
  PARAMETER_LABELS,
  SCOPE_LABELS,
  WORK_SYSTEM_LABELS,
} from "@/lib/constants.mjs";
import { safeHostLabel, safeHttpUrl } from "@/lib/domain/url.mjs";
import StatusBadge, { formatDate } from "./StatusBadge";
import SaveButton from "./SaveButton";
import { DeadlineText } from "./OpportunityCard";
import { CalendarIcon, ExternalIcon, PinIcon } from "./Icons";

function Section({ title, children }) {
  return (
    <section className="border-t border-line py-4">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

function semesterText(opp) {
  const { min_semester: min, max_semester: max } = opp;
  if (min && max) return `Semester ${min}–${max}`;
  if (min) return `Minimal semester ${min}`;
  if (max) return `Maksimal semester ${max}`;
  return null;
}

function boostSourceLabel(preferenceBoost, activityBoost) {
  if (preferenceBoost > 0 && activityBoost > 0) return "preferensi dan peluang yang kamu simpan";
  if (preferenceBoost > 0) return "preferensi kamu";
  return "peluang yang kamu simpan";
}

function Relevance({ match }) {
  if (match?.scorePercent == null) {
    return <p className="text-sm text-muted">{match?.rationale}</p>;
  }
  return (
    <div>
      <p className="mb-1 text-sm">
        <span className="tabular text-2xl font-semibold text-accent">{match.scorePercent}%</span>{" "}
        <span className="font-semibold">{match.category}</span>
      </p>
      <p className="mb-3 text-sm text-muted">{match.rationale}</p>
      <dl className="grid gap-2">
        {match.breakdown.map((b) => (
          <div key={b.key} className="grid grid-cols-[8rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
            <dt className="text-muted">
              {PARAMETER_LABELS[b.key]} <span className="tabular text-xs">({Math.round(b.weight * 100)}%)</span>
            </dt>
            <dd className="h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(b.ratio * 100)}%` }} />
            </dd>
            <dd className="tabular text-right">{Math.round(b.ratio * 100)}%</dd>
          </div>
        ))}
      </dl>
      {(match.activityBoost > 0 || match.preferenceBoost > 0) && (
        <p className="mt-2 text-xs text-muted">
          Termasuk penyesuaian kecil dari {boostSourceLabel(match.preferenceBoost, match.activityBoost)} (
          <span className="tabular">+{(match.activityBoost + match.preferenceBoost).toFixed(1)}</span> poin).
        </p>
      )}
      <p className="mt-3 border-l-2 border-warn pl-3 text-xs text-muted">
        Skor relevansi hanya menentukan urutan rekomendasi, bukan jaminan kamu memenuhi syarat atau diterima. Periksa
        persyaratan resmi dari penyelenggara.
      </p>
    </div>
  );
}

export default function OpportunityDetail({ opp, today }) {
  const registrationUrl = safeHttpUrl(opp.registration_url);
  const openUrl = safeHttpUrl(opp.openUrl);
  const sourceUrl = safeHttpUrl(opp.source_url);
  const updatedLabel = formatDate(opp.updated_at);

  const meta = [
    opp.location && { Icon: PinIcon, text: opp.location },
    opp.work_system && { text: WORK_SYSTEM_LABELS[opp.work_system] },
    opp.compensation && { text: COMPENSATION_LABELS[opp.compensation] },
    opp.scope && { text: SCOPE_LABELS[opp.scope] },
  ].filter(Boolean);

  return (
    <article>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold uppercase tracking-wide text-accent">{CATEGORY_LABELS[opp.category]}</span>
        <StatusBadge status={opp.deadlineStatus} />
      </div>
      <h1 className="mb-1 text-2xl font-semibold text-ink">{opp.title}</h1>
      {opp.organizer && <p className="mb-3 text-muted">{opp.organizer}</p>}

      <p className="mb-3 flex items-center gap-1.5 text-sm">
        <CalendarIcon width={16} height={16} className="text-muted" />
        <span className="text-muted">Tenggat:</span> <DeadlineText opp={opp} today={today} />
      </p>

      {meta.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          {meta.map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-1">
              {Icon && <Icon width={15} height={15} />}
              {text}
            </li>
          ))}
        </ul>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {registrationUrl && (
          <a
            href={registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-inner bg-accent px-4 text-sm font-semibold text-page hover:bg-accent-hover"
          >
            Daftar di situs resmi <ExternalIcon width={15} height={15} />
          </a>
        )}
        {openUrl && openUrl !== registrationUrl && (
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-inner border border-line-strong px-4 text-sm font-medium hover:border-accent hover:text-accent"
          >
            Sumber informasi <ExternalIcon width={15} height={15} />
          </a>
        )}
        <SaveButton opportunityId={opp.id} saved={opp.saved} />
      </div>

      {opp.summary && <p className="max-w-[65ch] text-ink">{opp.summary}</p>}

      <Section title="Relevansi untuk kamu">
        <Relevance match={opp.match} />
      </Section>

      {opp.requirements?.length > 0 && (
        <Section title="Persyaratan dari penyelenggara">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {opp.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Kualifikasi peserta">
        <dl className="grid gap-1.5 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
          <dt className="text-muted">Jenjang</dt>
          <dd>{opp.eligible_levels?.length ? opp.eligible_levels.join(", ") : "Tidak dibatasi"}</dd>
          <dt className="text-muted">Program studi</dt>
          <dd>{opp.is_general || !opp.eligible_majors?.length ? "Semua jurusan" : opp.eligible_majors.join(", ")}</dd>
          <dt className="text-muted">Semester</dt>
          <dd>{semesterText(opp) || "Tidak disebutkan"}</dd>
          <dt className="text-muted">Bidang</dt>
          <dd>{(opp.domains || []).map((d) => DOMAIN_LABELS[d] || d).join(", ") || "-"}</dd>
        </dl>
      </Section>

      {opp.tags?.length > 0 && (
        <Section title="Keahlian & topik">
          <ul className="flex flex-wrap gap-1.5">
            {opp.tags.map((t) => (
              <li key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs">
                {t}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {opp.benefits?.length > 0 && (
        <Section title="Manfaat">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {opp.benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Section>
      )}

      <p className="border-t border-line pt-3 text-xs text-muted">
        Dikumpulkan otomatis dari{" "}
        {sourceUrl ? (
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
            {safeHostLabel(sourceUrl)}
          </a>
        ) : (
          "sumber publik"
        )}
        {updatedLabel ? `; terakhir diperbarui ${updatedLabel}` : ""}. Selalu cek ulang di situs resmi penyelenggara.
      </p>
    </article>
  );
}
