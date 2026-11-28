import Link from "next/link";
import { after } from "next/server";
import ExploreFilters from "@/components/ExploreFilters";
import LinkPending from "@/components/LinkPending";
import OpportunityCard from "@/components/OpportunityCard";
import OpportunityDetail from "@/components/OpportunityDetail";
import ScoringExplainer from "@/components/ScoringExplainer";
import EmptyState from "@/components/EmptyState";
import { ArrowLeftIcon, BriefcaseIcon, CompassIcon, GraduationIcon, SearchIcon, TrophyIcon } from "@/components/Icons";
import { getDashboardFeed, logView } from "@/lib/data";
import {
  paginate,
  parseExploreState,
  sortOpportunities,
  toExploreQuery,
} from "@/lib/domain/explore.mjs";

export const metadata = { title: "Jelajah" };

const TABS = [
  ["", "Semua", CompassIcon],
  ["magang", "Magang", BriefcaseIcon],
  ["beasiswa", "Beasiswa", GraduationIcon],
  ["lomba", "Kompetisi", TrophyIcon],
];

function withOpportunityId(query, id) {
  if (!id) return `/explore${query}`;
  return `/explore${query}${query ? "&" : "?"}opportunityId=${encodeURIComponent(id)}`;
}

export default async function ExplorePage({ searchParams }) {
  const params = await searchParams;
  const state = parseExploreState(params);
  const currentQuery = toExploreQuery(state);
  const selectedId = typeof params.opportunityId === "string" ? params.opportunityId : null;
  const { session, items, today, selected: detail } = await getDashboardFeed(withOpportunityId(currentQuery, selectedId), {
    state,
    selectedId,
  });

  const sorted = sortOpportunities(items, state.sort);
  const { items: visible, total, hasMore } = paginate(sorted, state.page);
  const selected = detail?.status === "active" && detail.deadlineStatus !== "expired" ? detail : null;
  const selectedOutsideFilter = Boolean(selected && !items.some((o) => o.id === selected.id));

  if (selected) after(() => logView(session.accessToken, session.user.id, selected.id));

  const showScore = state.mode === "for-you";
  const nextPageQuery = toExploreQuery(state, { page: state.page + 1 });

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-title font-semibold">Jelajah peluang</h1>
          <p className="mt-1 text-sm text-muted">
            {state.mode === "for-you"
              ? "Diurutkan dari yang paling relevan dengan profil kamu."
              : "Semua peluang aktif, tanpa dibatasi skor relevansi."}
          </p>
        </div>
        <nav aria-label="Mode" className="grid w-full grid-cols-2 rounded-inner bg-surface p-1 text-sm sm:inline-flex sm:w-auto">
          {[
            ["for-you", "Untuk Kamu"],
            ["all", "Semua peluang"],
          ].map(([mode, label]) => (
            <Link
              key={mode}
              href={`/explore${toExploreQuery(state, { mode, page: 1 })}`}
              scroll={false}
              aria-current={state.mode === mode ? "page" : undefined}
              className={`inline-flex min-h-9 items-center justify-center rounded-[calc(var(--radius-inner)-2px)] px-3 transition-colors ${
                state.mode === mode ? "bg-raised font-semibold text-ink shadow-sm shadow-ink/10" : "text-muted hover:text-ink"
              }`}
            >
              {label}
              <LinkPending />
            </Link>
          ))}
        </nav>
      </div>

      <nav aria-label="Kategori" className="mb-4">
        <ul className="grid grid-cols-4 border-b border-line sm:flex sm:min-w-max sm:gap-1">
          {TABS.map(([key, label, Icon]) => {
            const current = state.category === key;
            return (
              <li key={label}>
                <Link
                  href={`/explore${toExploreQuery(state, { category: key, page: 1 })}`}
                  scroll={false}
                  aria-current={current ? "page" : undefined}
                  className={`relative flex min-h-tap w-full items-center justify-center gap-1 px-1 text-xs transition-colors sm:w-auto sm:justify-start sm:gap-2 sm:px-3 sm:text-sm ${
                    current ? "font-semibold text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  <LinkPending className="inline-flex shrink-0 text-accent" spinnerClassName="size-3.5 sm:size-4">
                    <Icon width={14} height={14} className="shrink-0 sm:size-4" />
                  </LinkPending>
                  <span className="truncate">{label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-1 -bottom-px h-0.5 origin-left bg-accent transition-transform duration-200 sm:inset-x-2 ${
                      current ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <ExploreFilters key={currentQuery} state={state} total={total} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section aria-label="Daftar peluang" className={selected ? "hidden min-w-0 lg:block" : "min-w-0"}>
          {visible.length === 0 ? (
            <EmptyState
              Icon={SearchIcon}
              title="Belum ada peluang yang cocok"
              body="Coba kurangi filter, ganti kata kunci, atau lihat semua peluang aktif."
              action={
                <Link href={`/explore${toExploreQuery({ mode: "all", page: 1 }, {})}`} className="btn btn-secondary">
                  Lihat semua peluang
                </Link>
              }
            />
          ) : (
            <div className="grid min-w-0 gap-3">
              {visible.map((o) => (
                <OpportunityCard
                  key={o.id}
                  opp={o}
                  today={today}
                  href={withOpportunityId(currentQuery, o.id)}
                  showScore={showScore}
                  active={o.id === selected?.id}
                  scroll={false}
                />
              ))}
              {hasMore && (
                <Link href={withOpportunityId(nextPageQuery, selected?.id)} scroll={false} className="btn btn-secondary mt-1 w-full">
                  Muat lebih banyak
                  <LinkPending />
                </Link>
              )}
            </div>
          )}
        </section>

        <aside aria-label="Detail peluang" className={selected ? "min-w-0" : "hidden min-w-0 lg:block"}>
          <div className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-outer lg:border lg:border-line lg:bg-raised lg:p-6">
            {selected ? (
              <>
                <Link href={`/explore${currentQuery}`} scroll={false} className="btn btn-quiet -ml-3 mb-3 px-3 lg:hidden">
                  <ArrowLeftIcon width={16} height={16} /> Kembali ke daftar
                </Link>
                {selectedOutsideFilter && (
                  <p className="mb-4 rounded-inner bg-warn-soft px-3 py-2 text-xs text-warn">
                    Peluang ini berada di luar filter yang sedang aktif.
                  </p>
                )}
                <OpportunityDetail opp={selected} today={today} compact />
                <Link href={`/opportunities/${selected.id}`} className="mt-2 inline-flex text-sm font-semibold text-accent hover:underline">
                  Buka di halaman sendiri
                </Link>
              </>
            ) : (
              <ScoringExplainer />
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
