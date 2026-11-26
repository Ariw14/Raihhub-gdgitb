import Link from "next/link";
import { ArrowLeftIcon, CalendarIcon } from "@/components/Icons";
import OpportunityCard, { DeadlineText } from "@/components/OpportunityCard";
import SaveButton from "@/components/SaveButton";
import { getDashboardFeed } from "@/lib/data";
import { CLOSING_SOON_DAYS } from "@/lib/domain/deadline.mjs";
import { sortOpportunities } from "@/lib/domain/explore.mjs";
import { resolveNotice } from "@/lib/domain/notices.mjs";

export const metadata = { title: "Home" };

function Block({ title, action, children, empty }) {
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        {action}
      </div>
      {children || <p className="py-6 text-sm text-muted">{empty}</p>}
    </section>
  );
}

const cardHref = (o) => `/opportunities/${o.id}`;

function ClosingSoon({ items, today }) {
  return (
    <section className="border-t-2 border-accent bg-accent-soft px-5 pb-1 pt-5 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold">Tenggat mendekat</h2>
        <Link
          href={`/explore?mode=all&deadline=${CLOSING_SOON_DAYS}&sort=deadline`}
          className="text-sm font-semibold text-accent hover:underline"
        >
          Lihat semua
        </Link>
      </div>
      {items.length ? (
        <ul className="mt-2 divide-y divide-accent/15">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-3.5">
              <div className="min-w-0">
                <Link href={cardHref(item)} className="text-sm font-semibold hover:text-accent hover:underline">
                  {item.title}
                </Link>
                <p className="mt-1 flex items-start gap-1.5 text-xs text-warn">
                  <CalendarIcon width={14} height={14} className="mt-0.5 shrink-0" />
                  <DeadlineText opp={item} today={today} />
                </p>
              </div>
              <SaveButton opportunityId={item.id} saved={item.saved} compact />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-sm text-muted">Tidak ada peluang yang tutup dalam {CLOSING_SOON_DAYS} hari.</p>
      )}
    </section>
  );
}

export default async function HomePage({ searchParams }) {
  const { welcome, notice } = await searchParams;
  const noticeMessage = resolveNotice(notice);
  const { profile, items, today, totalActive } = await getDashboardFeed("/home");

  const forYou = sortOpportunities(items, "relevance").slice(0, 6);
  const forYouIds = new Set(forYou.map((o) => o.id));
  const closingSoon = sortOpportunities(
    items.filter((o) => o.deadlineStatus === "closing_soon"),
    "deadline",
  ).slice(0, 5);
  const newestPool = sortOpportunities(
    items.filter((o) => !forYouIds.has(o.id)),
    "newest",
  );
  const relevantNewest = newestPool.filter((o) => (o.match.scorePercent ?? 0) >= 60);
  const newest = (relevantNewest.length >= 3 ? relevantNewest : newestPool.length ? newestPool : sortOpportunities(items, "newest")).slice(0, 5);
  const scored = items.some((o) => o.match.scorePercent != null);
  const list = (rows, showScore) =>
    rows.length ? (
      <div>
        {rows.map((o) => (
          <OpportunityCard key={o.id} opp={o} today={today} href={cardHref(o)} showScore={showScore} />
        ))}
      </div>
    ) : null;

  return (
    <>
      <header className="mb-8 border-b border-line pb-6 sm:mb-10 sm:pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className="text-3xl font-semibold sm:text-4xl">
              Halo, {(profile.full_name || "Mahasiswa")}
            </h1>
            <p className="mt-2 text-sm text-muted sm:text-base">
              {profile.major} · semester {profile.semester}
            </p>
          </div>
          <Link
            href="/explore?mode=all"
            className="inline-flex min-h-10 items-center gap-2 rounded-inner border border-line-strong px-3 text-sm font-semibold text-accent hover:border-accent hover:bg-accent-soft"
          >
            {totalActive} peluang aktif
            <ArrowLeftIcon width={15} height={15} className="rotate-180" />
          </Link>
        </div>
        {welcome && <p className="mt-3 text-sm text-ok">Profil tersimpan. Ini rekomendasi pertamamu.</p>}
        {noticeMessage && <p className="mt-1 text-sm text-warn">{noticeMessage}</p>}
        {!scored && items.length > 0 && (
          <p className="mt-3 text-sm text-warn">
            Skor belum bisa dihitung. <Link href="/profile/edit" className="underline">Lengkapi minat atau keahlian</Link>.
          </p>
        )}
      </header>

      <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-12">
        <Block
          title="Untuk Kamu"
          action={
            <Link href="/explore" className="text-sm font-semibold text-accent hover:underline">
              Lihat semua
            </Link>
          }
          empty="Belum ada peluang aktif."
        >
          {list(forYou, true)}
        </Block>

        <div className="grid gap-8">
          <ClosingSoon items={closingSoon} today={today} />
          <Block title="Peluang baru" empty="Belum ada peluang baru.">
            {list(newest, false)}
          </Block>
        </div>
      </div>
    </>
  );
}
