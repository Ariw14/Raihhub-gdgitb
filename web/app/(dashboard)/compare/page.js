import Link from "next/link";
import CategoryBadge from "@/components/CategoryBadge";
import EmptyState from "@/components/EmptyState";
import SaveButton from "@/components/SaveButton";
import StatusBadge from "@/components/StatusBadge";
import { CompareToggle } from "@/components/Compare";
import { DeadlineText, levelText, placeText, ScoreFigure } from "@/components/OpportunityCard";
import { CompareIcon, ExternalIcon } from "@/components/Icons";
import { COMPENSATION_LABELS, DOMAIN_LABELS, SCOPE_LABELS } from "@/lib/constants.mjs";
import { getDashboardFeed } from "@/lib/data";
import { safeHttpUrl } from "@/lib/domain/url.mjs";

export const metadata = { title: "Bandingkan" };

const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function ComparePage({ searchParams }) {
  const { ids: raw = "" } = await searchParams;
  const ids = [...new Set(String(raw).split(",").filter((id) => UUID_RE.test(id)))].slice(0, 3);
  const { items, today } = await getDashboardFeed("/compare");
  const byId = new Map(items.map((o) => [o.id, o]));
  const rows = ids.map((id) => byId.get(id)).filter(Boolean);

  const fields = [
    ["Status", (o) => <StatusBadge status={o.deadlineStatus} />],
    ["Tenggat", (o) => <DeadlineText opp={o} today={today} />],
    ["Penyelenggara", (o) => o.organizer || "—"],
    ["Lokasi & sistem", (o) => placeText(o) || "—"],
    ["Kompensasi", (o) => COMPENSATION_LABELS[o.compensation] || "—"],
    ["Jenjang", (o) => levelText(o) || "—"],
    ["Semester", (o) => (o.min_semester || o.max_semester ? `${o.min_semester ?? 1}–${o.max_semester ?? "…"}` : "Tidak dibatasi")],
    ["Cakupan", (o) => SCOPE_LABELS[o.scope] || "—"],
    ["Bidang", (o) => (o.domains || []).map((d) => DOMAIN_LABELS[d] || d).join(", ") || "—"],
  ];

  return (
    <>
      <header className="mb-6">
        <h1 className="text-title font-semibold">Bandingkan peluang</h1>
        <p className="mt-1 text-muted">Pilih hingga 3 peluang lewat tombol Bandingkan di kartu.</p>
      </header>

      {rows.length < 2 ? (
        <EmptyState
          Icon={CompareIcon}
          title="Pilih minimal 2 peluang"
          body={ids.length > rows.length ? "Sebagian peluang sudah tidak aktif atau tidak ditemukan." : "Tekan Bandingkan di kartu peluang, lalu buka tray perbandingan."}
          action={<Link href="/explore" className="btn btn-primary">Buka Jelajah</Link>}
        />
      ) : (
        <ul className={`grid gap-4 ${rows.length === 3 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2"}`}>
          {rows.map((o) => {
            const url = safeHttpUrl(o.registration_url) || safeHttpUrl(o.openUrl);
            return (
              <li key={o.id} className="flex flex-col rounded-outer border border-line bg-raised p-5">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <CategoryBadge category={o.category} />
                    <h2 className="mt-2 text-heading font-semibold">
                      <Link href={`/opportunities/${o.id}`} className="hover:text-accent">
                        {o.title}
                      </Link>
                    </h2>
                    {o.organizer && <p className="mt-0.5 text-sm text-muted">{o.organizer}</p>}
                  </div>
                  <ScoreFigure match={o.match} />
                </div>
                <dl className="mt-4 grid flex-1 content-start gap-x-4 gap-y-2.5 border-t border-line pt-4 text-sm grid-cols-[7.5rem_minmax(0,1fr)]">
                  {fields.map(([label, render]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted">{label}</dt>
                      <dd>{render(o)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                  {url && (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-primary px-3">
                      Situs resmi <ExternalIcon width={14} height={14} />
                    </a>
                  )}
                  <Link href={`/opportunities/${o.id}`} className="btn btn-secondary px-3">
                    Detail
                  </Link>
                  <SaveButton opportunityId={o.id} saved={o.saved} compact />
                  <CompareToggle id={o.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
