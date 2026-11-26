import Link from "next/link";
import BookmarkStatus from "@/components/BookmarkStatus";
import CategoryBadge from "@/components/CategoryBadge";
import EmptyState from "@/components/EmptyState";
import SaveButton from "@/components/SaveButton";
import StatusBadge from "@/components/StatusBadge";
import { DeadlineText } from "@/components/OpportunityCard";
import { BookmarkIcon } from "@/components/Icons";
import { BOOKMARK_STATUS_LABELS } from "@/lib/constants.mjs";
import { getDashboardFeed } from "@/lib/data";
import { daysUntil } from "@/lib/domain/deadline.mjs";
import { sortOpportunities } from "@/lib/domain/explore.mjs";

export const metadata = { title: "Tersimpan" };

const GROUPS = [
  { key: "week", title: "Tutup minggu ini", test: (d) => d !== null && d >= 0 && d <= 7 },
  { key: "month", title: "Tutup 30 hari ke depan", test: (d) => d !== null && d > 7 && d <= 30 },
  { key: "later", title: "Masih lama atau tanpa tenggat", test: (d) => d === null || d > 30 },
];

function Row({ o, today, withStatus }) {
  return (
    <li className="group relative grid gap-3 rounded-outer border border-line bg-raised p-4 transition-colors hover:border-line-strong has-[a[data-primary]:focus-visible]:outline-2 has-[a[data-primary]:focus-visible]:outline-focus sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <CategoryBadge category={o.category} />
          <StatusBadge status={o.deadlineStatus} />
        </div>
        <Link
          href={`/opportunities/${o.id}`}
          data-primary
          className="font-semibold after:absolute after:inset-0 after:rounded-outer focus-visible:outline-none group-hover:text-accent"
        >
          {o.title}
        </Link>
        <p className="mt-0.5 text-sm text-muted">
          {o.organizer ? `${o.organizer} · ` : ""}
          <DeadlineText opp={o} today={today} />
        </p>
      </div>
      <div className="relative z-10 flex flex-wrap items-center gap-2">
        {withStatus && <BookmarkStatus key={o.savedStatus} opportunityId={o.id} status={o.savedStatus} />}
        <SaveButton opportunityId={o.id} saved={o.saved} compact />
      </div>
    </li>
  );
}

export default async function SavedPage({ searchParams }) {
  const { status } = await searchParams;
  const { items, today, features } = await getDashboardFeed("/saved", { savedOnly: true });
  const filter = features.bookmarkStatus && Object.hasOwn(BOOKMARK_STATUS_LABELS, status) ? status : "";
  const list = filter ? items.filter((o) => o.savedStatus === filter) : items;

  const open = sortOpportunities(list.filter((o) => o.deadlineStatus !== "expired"), "deadline");
  const closed = list.filter((o) => o.deadlineStatus === "expired");
  const groups = GROUPS.map((g) => ({ ...g, rows: open.filter((o) => g.test(daysUntil(o.deadline, today))) }));
  const counts = Object.fromEntries(Object.keys(BOOKMARK_STATUS_LABELS).map((k) => [k, items.filter((o) => o.savedStatus === k).length]));

  return (
    <>
      <header className="mb-6">
        <h1 className="text-title font-semibold">Tersimpan</h1>
        <p className="mt-1 text-muted">
          <span className="tabular">{items.length}</span> peluang dipantau, diurutkan dari tenggat terdekat.
        </p>
      </header>

      {features.bookmarkStatus && items.length > 0 && (
        <nav aria-label="Filter status" className="-mx-gutter mb-6 overflow-x-auto px-gutter">
          <ul className="flex min-w-max gap-2">
            {[["", "Semua", items.length], ...Object.entries(BOOKMARK_STATUS_LABELS).map(([k, l]) => [k, l, counts[k]])].map(
              ([key, label, n]) => (
                <li key={label}>
                  <Link
                    href={key ? `/saved?status=${key}` : "/saved"}
                    aria-current={filter === key ? "page" : undefined}
                    className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-sm transition-colors ${
                      filter === key ? "bg-ink font-semibold text-page" : "bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                    <span className="tabular text-xs">{n}</span>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
      )}

      {items.length === 0 ? (
        <EmptyState
          Icon={BookmarkIcon}
          title="Belum ada peluang tersimpan"
          body="Simpan peluang dari Jelajah untuk memantau tenggatnya di sini."
          action={<Link href="/explore" className="btn btn-primary">Cari peluang</Link>}
        />
      ) : list.length === 0 ? (
        <p className="text-sm text-muted">Tidak ada peluang dengan status ini.</p>
      ) : (
        <div className="grid max-w-4xl gap-8">
          {groups.map((g) =>
            g.rows.length ? (
              <section key={g.key} aria-labelledby={`grp-${g.key}`}>
                <h2 id={`grp-${g.key}`} className="mb-3 flex items-baseline gap-2 text-heading font-semibold">
                  {g.title} <span className="tabular text-sm font-normal text-muted">{g.rows.length}</span>
                </h2>
                <ul className="grid gap-3">
                  {g.rows.map((o) => <Row key={o.id} o={o} today={today} withStatus={features.bookmarkStatus} />)}
                </ul>
              </section>
            ) : null,
          )}
          {closed.length > 0 && (
            <section aria-labelledby="grp-closed">
              <h2 id="grp-closed" className="mb-1 flex items-baseline gap-2 text-heading font-semibold">
                Sudah ditutup <span className="tabular text-sm font-normal text-muted">{closed.length}</span>
              </h2>
              <p className="mb-3 text-sm text-muted">Tetap disimpan sebagai arsip.</p>
              <ul className="grid gap-3">
                {closed.map((o) => <Row key={o.id} o={o} today={today} withStatus={features.bookmarkStatus} />)}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
