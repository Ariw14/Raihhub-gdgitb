import {
  COMPENSATION_LABELS,
  DOMAIN_LABELS,
  PARAMETER_LABELS,
  SCOPE_LABELS,
} from "@/lib/constants.mjs";
import { safeHostLabel, safeHttpUrl } from "@/lib/domain/url.mjs";
import CategoryBadge from "./CategoryBadge";
import { CompareToggle } from "./Compare";
import StatusBadge, { formatDate } from "./StatusBadge";
import SaveButton from "./SaveButton";
import { DeadlineText, levelText, placeText, ScoreFigure } from "./OpportunityCard";
import { CalendarIcon, ExternalIcon, GraduationIcon, PinIcon, WalletIcon } from "./Icons";

function Section({ title, as: Heading = "h2", children }) {
  return (
    <section className="border-t border-line py-5">
      <Heading className="mb-3 text-heading font-semibold">{title}</Heading>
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
      <div className="mb-4 flex items-start justify-between gap-4">
        <p className="max-w-[55ch] text-sm text-muted">{match.rationale}</p>
        <ScoreFigure match={match} size="lg" />
      </div>
      <dl className="grid gap-2.5">
        {match.breakdown.map((b) => (
          <div key={b.key} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.75rem] items-center gap-3 text-sm">
            <dt className="text-muted">
              {PARAMETER_LABELS[b.key]} <span className="tabular text-xs">({Math.round(b.weight * 100)}%)</span>
            </dt>
            <dd className="meter" aria-hidden="true">
              <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, b.ratio))})` }} />
            </dd>
            <dd className="tabular text-right">{Math.round(b.ratio * 100)}%</dd>
          </div>
        ))}
      </dl>
      {(match.activityBoost > 0 || match.preferenceBoost > 0) && (
        <p className="mt-3 text-xs text-muted">
          Termasuk penyesuaian kecil dari {boostSourceLabel(match.preferenceBoost, match.activityBoost)} (
          <span className="tabular">+{(match.activityBoost + match.preferenceBoost).toFixed(1)}</span> poin).
        </p>
      )}
      <p className="mt-4 rounded-inner bg-warn-soft px-3 py-2 text-xs text-warn">
        Skor relevansi hanya menentukan urutan rekomendasi, bukan jaminan kamu memenuhi syarat atau diterima.
      </p>
    </div>
  );
}

function List({ items }) {
  return (
    <ul className="grid gap-1.5 text-sm">
      {items.map((r) => (
        <li key={r} className="flex gap-2.5">
          <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-line-strong" />
          <span>{r}</span>
        </li>
      ))}
    </ul>
  );
}

/** Tanggal yang benar-benar ada di data: ditemukan → diperbarui → tenggat. */
function Timeline({ opp, today }) {
  const rows = [
    opp.scraped_at && { label: "Ditemukan RaihHub", value: formatDate(opp.scraped_at) },
    opp.updated_at && { label: "Terakhir diperbarui", value: formatDate(opp.updated_at) },
    { label: "Tenggat pendaftaran", value: <DeadlineText opp={opp} today={today} />, strong: true },
  ].filter(Boolean);
  return (
    <ol className="grid gap-0">
      {rows.map((r, i) => (
        <li key={r.label} className="relative grid grid-cols-[1rem_minmax(0,1fr)] gap-3 pb-4 last:pb-0">
          <span aria-hidden="true" className="relative flex justify-center">
            <span className={`mt-1.5 size-2.5 rounded-full ${r.strong ? "bg-accent" : "bg-line-strong"}`} />
            {i < rows.length - 1 && <span className="absolute top-4 bottom-[-0.25rem] w-px bg-line" />}
          </span>
          <div className="text-sm">
            <p className="text-muted">{r.label}</p>
            <p className={r.strong ? "font-semibold" : undefined}>{r.value}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Actions({ opp, registrationUrl, openUrl, stacked = false }) {
  return (
    <div className={stacked ? "grid gap-2" : "flex flex-wrap gap-2"}>
      {registrationUrl ? (
        <a href={registrationUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          Daftar di situs resmi <ExternalIcon width={15} height={15} />
        </a>
      ) : null}
      {openUrl && openUrl !== registrationUrl && (
        <a href={openUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          Buka sumber asli <ExternalIcon width={15} height={15} />
        </a>
      )}
      <div className={stacked ? "flex gap-2 [&>*]:flex-1 [&_button]:w-full" : "flex gap-2"}>
        <SaveButton opportunityId={opp.id} saved={opp.saved} />
        <CompareToggle id={opp.id} />
      </div>
    </div>
  );
}

/**
 * Detail peluang. compact = panel samping Explore (satu kolom, heading h2).
 * Halaman penuh: konten + rail sticky (desktop) + action bar sticky (mobile).
 */
export default function OpportunityDetail({ opp, today, compact = false }) {
  const registrationUrl = safeHttpUrl(opp.registration_url);
  const openUrl = safeHttpUrl(opp.openUrl);
  const sourceUrl = safeHttpUrl(opp.source_url);
  const Title = compact ? "h2" : "h1";
  const Sub = compact ? "h3" : "h2";
  const place = placeText(opp);
  const levels = levelText(opp);

  const facts = [
    { Icon: CalendarIcon, label: "Tenggat", node: <DeadlineText opp={opp} today={today} /> },
    place && { Icon: PinIcon, label: "Lokasi & sistem", node: place },
    opp.compensation && { Icon: WalletIcon, label: "Kompensasi", node: COMPENSATION_LABELS[opp.compensation] },
    levels && { Icon: GraduationIcon, label: "Jenjang", node: levels },
  ].filter(Boolean);

  const body = (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <CategoryBadge category={opp.category} />
        <StatusBadge status={opp.deadlineStatus} />
        {opp.scope && <span className="text-xs text-muted">{SCOPE_LABELS[opp.scope]}</span>}
      </div>
      <Title className={`${compact ? "text-xl" : "text-title"} font-semibold text-ink`}>{opp.title}</Title>
      {opp.organizer && <p className="mt-1 text-muted">{opp.organizer}</p>}

      <dl className={`my-5 grid gap-3 rounded-outer bg-surface p-4 text-sm sm:grid-cols-2 ${compact ? "" : "lg:hidden"}`}>
        {facts.map(({ Icon, label, node }) => (
          <div key={label} className="flex gap-2.5">
            <Icon width={16} height={16} className="mt-0.5 shrink-0 text-muted" />
            <div>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-medium">{node}</dd>
            </div>
          </div>
        ))}
      </dl>

      {compact && (
        <div className="mb-5">
          <Actions opp={opp} registrationUrl={registrationUrl} openUrl={openUrl} />
        </div>
      )}

      <Section title="Deskripsi" as={Sub}>
        <p className="max-w-[68ch]">{opp.summary || "Penyelenggara tidak mencantumkan deskripsi. Buka sumber asli untuk informasi lengkap."}</p>
      </Section>

      <Section title="Relevansi untuk kamu" as={Sub}>
        <Relevance match={opp.match} />
      </Section>

      {opp.requirements?.length > 0 && (
        <Section title="Persyaratan" as={Sub}>
          <List items={opp.requirements} />
        </Section>
      )}

      <Section title="Kualifikasi peserta" as={Sub}>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
          <dt className="text-muted">Jenjang</dt>
          <dd>{opp.eligible_levels?.length ? opp.eligible_levels.join(", ") : "Tidak dibatasi"}</dd>
          <dt className="text-muted">Program studi</dt>
          <dd>{opp.is_general || !opp.eligible_majors?.length ? "Semua jurusan" : opp.eligible_majors.join(", ")}</dd>
          <dt className="text-muted">Semester</dt>
          <dd>{semesterText(opp) || "Tidak disebutkan"}</dd>
          <dt className="text-muted">Bidang</dt>
          <dd>{(opp.domains || []).map((d) => DOMAIN_LABELS[d] || d).join(", ") || "Tidak disebutkan"}</dd>
        </dl>
        {opp.tags?.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {opp.tags.map((t) => (
              <li key={t} className="rounded-full bg-surface px-2.5 py-1 text-xs">
                {t}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {opp.benefits?.length > 0 && (
        <Section title="Benefit" as={Sub}>
          <List items={opp.benefits} />
        </Section>
      )}

      <Section title="Timeline" as={Sub}>
        <Timeline opp={opp} today={today} />
      </Section>

      <Section title="Cara pendaftaran" as={Sub}>
        <ol className="grid list-decimal gap-1.5 pl-5 text-sm marker:font-semibold marker:text-muted">
          <li>Baca persyaratan dan kualifikasi di halaman ini.</li>
          <li>Buka situs resmi penyelenggara dan cocokkan informasinya.</li>
          <li>
            Kirim pendaftaran sebelum tenggat
            {opp.deadline ? <> (<DeadlineText opp={opp} today={today} />)</> : ""}.
          </li>
        </ol>
        {!registrationUrl && !openUrl && (
          <p className="mt-3 text-sm text-muted">Tautan pendaftaran tidak tersedia di sumber.</p>
        )}
      </Section>

      <Section title="Sumber informasi" as={Sub}>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
          <dt className="text-muted">Sumber</dt>
          <dd>
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                {safeHostLabel(sourceUrl)} <ExternalIcon width={13} height={13} />
              </a>
            ) : (
              "Sumber publik"
            )}
          </dd>
          {opp.scraped_at && (
            <>
              <dt className="text-muted">Ditemukan</dt>
              <dd>{formatDate(opp.scraped_at)}</dd>
            </>
          )}
          <dt className="text-muted">Diperbarui</dt>
          <dd>{formatDate(opp.updated_at) || "Tidak diketahui"}</dd>
          <dt className="text-muted">Status tenggat</dt>
          <dd>
            <StatusBadge status={opp.deadlineStatus} />
          </dd>
        </dl>
        <p className="mt-4 text-xs text-muted">
          Informasi ini dikumpulkan otomatis dari sumber publik dan tidak diverifikasi oleh RaihHub. Selalu cek ulang di
          situs resmi penyelenggara sebelum mendaftar.
        </p>
      </Section>
    </div>
  );

  if (compact) return <article>{body}</article>;

  return (
    <article className="pb-24 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10 lg:pb-0">
      {body}
      <aside aria-label="Ringkasan & pendaftaran" className="hidden lg:block">
        <div className="sticky top-24 grid gap-5 rounded-outer border border-line bg-raised p-5">
          <dl className="grid gap-3 text-sm">
            {facts.map(({ Icon, label, node }) => (
              <div key={label} className="flex gap-2.5">
                <Icon width={16} height={16} className="mt-0.5 shrink-0 text-muted" />
                <div>
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-medium">{node}</dd>
                </div>
              </div>
            ))}
          </dl>
          <Actions opp={opp} registrationUrl={registrationUrl} openUrl={openUrl} stacked />
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(4rem+var(--safe-bottom))] z-20 border-t border-line bg-page/95 px-gutter py-3 motion-safe:animate-enter md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          {registrationUrl || openUrl ? (
            <a href={registrationUrl || openUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary flex-1">
              {registrationUrl ? "Daftar di situs resmi" : "Buka sumber asli"} <ExternalIcon width={15} height={15} />
            </a>
          ) : (
            <p className="flex-1 text-sm text-muted">Tautan pendaftaran tidak tersedia.</p>
          )}
          <SaveButton opportunityId={opp.id} saved={opp.saved} compact />
        </div>
      </div>
    </article>
  );
}
