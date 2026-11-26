import Link from "next/link";
import { after } from "next/server";
import ExploreFilters from "@/components/ExploreFilters";
import LinkPending from "@/components/LinkPending";
import OpportunityCard from "@/components/OpportunityCard";
import OpportunityDetail from "@/components/OpportunityDetail";
import { ArrowLeftIcon } from "@/components/Icons";
import { getDashboardFeed, logView } from "@/lib/data";
import {
  paginate,
  parseExploreState,
  sortOpportunities,
  toExploreQuery,
} from "@/lib/domain/explore.mjs";

export const metadata = { title: "Explore" };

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

  if (selected) {
    after(() => logView(session.accessToken, session.user.id, selected.id));
  }

  const showScore = state.mode === "for-you";
  const nextPageQuery = toExploreQuery(state, { page: state.page + 1 });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Explore</h1>
          <p className="text-sm text-muted">
            {state.mode === "for-you"
              ? "Diurutkan dari yang paling relevan dengan profil kamu."
              : "Semua peluang aktif, tanpa dibatasi skor relevansi."}
          </p>
        </div>
        <nav aria-label="Mode Explore" className="inline-flex rounded-outer border border-line p-1 text-sm">
          {[
            ["for-you", "Untuk Kamu"],
            ["all", "Semua Peluang"],
          ].map(([mode, label]) => (
            <Link
              key={mode}
              href={`/explore${toExploreQuery(state, { mode, page: 1 })}`}
              scroll={false}
              aria-current={state.mode === mode ? "page" : undefined}
              className={`rounded-inner px-3 py-1.5 ${
                state.mode === mode ? "bg-accent font-semibold text-page" : "text-muted hover:text-ink"
              }`}
            >
              {label}
              <LinkPending />
            </Link>
          ))}
        </nav>
      </div>

      <ExploreFilters key={currentQuery} state={state} total={total} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section aria-label="Daftar peluang" className={selected ? "hidden lg:block" : ""}>
          {visible.length === 0 ? (
            <div className="py-10 text-sm text-muted">
              <p className="mb-2">Tidak ada peluang yang cocok dengan filter ini.</p>
              <Link href={`/explore${toExploreQuery(parseExploreState({ mode: "all" }))}`} className="font-semibold text-accent">
                Lihat semua peluang
              </Link>
            </div>
          ) : (
            <>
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
                <Link
                  href={withOpportunityId(nextPageQuery, selected?.id)}
                  scroll={false}
                  className="mt-4 flex h-10 items-center justify-center rounded-inner border border-line-strong text-sm font-medium hover:border-accent hover:text-accent"
                >
                  Muat lebih banyak
                  <LinkPending />
                </Link>
              )}
            </>
          )}
        </section>

        <aside aria-label="Detail peluang" className={selected ? "" : "hidden lg:block"}>
          <div className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:border-l lg:border-line lg:pl-8">
            {selected ? (
              <>
                <Link
                  href={`/explore${currentQuery}`}
                  scroll={false}
                  className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink lg:hidden"
                >
                  <ArrowLeftIcon width={16} height={16} /> Kembali ke daftar
                </Link>
                {selectedOutsideFilter && (
                  <p className="mb-3 rounded-inner border border-warn/40 bg-surface px-3 py-2 text-xs text-warn">
                    Peluang ini berada di luar filter yang sedang aktif.
                  </p>
                )}
                <OpportunityDetail opp={selected} today={today} />
                <Link href={`/opportunities/${selected.id}`} className="mt-4 inline-block text-sm text-accent hover:text-accent-hover">
                  Buka di halaman sendiri
                </Link>
              </>
            ) : (
              <p className="py-10 text-sm text-muted">Pilih peluang di daftar untuk melihat detail dan persyaratannya.</p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
