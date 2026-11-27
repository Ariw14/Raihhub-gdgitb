import Link from "next/link";
import OpportunityCard, { DeadlineText } from "@/components/OpportunityCard";
import ProfileCompletion from "@/components/ProfileCompletion";
import CategoryBadge from "@/components/CategoryBadge";
import EmptyState from "@/components/EmptyState";
import SaveButton from "@/components/SaveButton";
import { ArrowRightIcon, ClockIcon, InboxIcon } from "@/components/Icons";
import { getDashboardFeed } from "@/lib/data";
import { CLOSING_SOON_DAYS, daysUntil } from "@/lib/domain/deadline.mjs";
import { sortOpportunities } from "@/lib/domain/explore.mjs";
import { resolveNotice } from "@/lib/domain/notices.mjs";

export const metadata = { title: "Beranda" };

const NEW_WINDOW_DAYS = 7;
const cardHref = (o) => `/opportunities/${o.id}`;

function Block({ title, href, linkLabel = "Lihat semua", children }) {
  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-heading font-semibold">{title}</h2>
        {href && (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent hover:underline">
            {linkLabel} <ArrowRightIcon width={14} height={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, href }) {
  return (
    <Link href={href} className="group rounded-outer border border-line bg-raised p-3 transition-colors hover:border-line-strong sm:p-4">
      <p className="tabular text-xl font-semibold text-ink sm:text-2xl">{value}</p>
      <p className="mt-0.5 text-xs leading-snug text-muted group-hover:text-ink sm:text-sm">{label}</p>
    </Link>
  );
}

function ClosingSoon({ items, today }) {
  return (
    <section aria-labelledby="tenggat" className="rounded-outer border border-line bg-raised p-5">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <h2 id="tenggat" className="flex items-center gap-2 text-heading font-semibold">
          <ClockIcon width={18} height={18} className="text-warn" />
          Tenggat terdekat
        </h2>
        <Link href={`/explore?mode=all&deadline=${CLOSING_SOON_DAYS}&sort=deadline`} className="text-sm font-semibold text-accent hover:underline">
          Semua
        </Link>
      </div>
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((item, i) => (
            <li key={item.id} className={`items-start justify-between gap-3 py-3 ${i >= 3 ? "hidden lg:flex" : "flex"}`}>
              <div className="min-w-0">
                <CategoryBadge category={item.category} />
                <Link href={cardHref(item)} className="mt-1.5 block break-words text-sm font-semibold hover:text-accent">
                  {item.title}
                </Link>
                <p className="mt-0.5 text-xs">
                  <DeadlineText opp={item} today={today} />
                </p>
              </div>
              <SaveButton opportunityId={item.id} saved={item.saved} compact />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-sm text-muted">Tidak ada peluang yang tutup dalam {CLOSING_SOON_DAYS} hari.</p>
      )}
    </section>
  );
}

export default async function HomePage({ searchParams }) {
  const { welcome, notice } = await searchParams;
  const noticeMessage = resolveNotice(notice);
  const { profile, items, today, totalActive } = await getDashboardFeed("/home");

  const forYou = sortOpportunities(items, "relevance").slice(0, 6);
  const shown = new Set(forYou.map((o) => o.id));
  const closingAll = items.filter((o) => o.deadlineStatus === "closing_soon");
  const closingSoon = sortOpportunities(closingAll, "deadline").slice(0, 5);
  const isNew = (o) => {
    const age = daysUntil(String(o.scraped_at || o.updated_at || "").slice(0, 10), today);
    return age !== null && age >= -NEW_WINDOW_DAYS;
  };
  const newCount = items.filter(isNew).length;
  const newestPool = sortOpportunities(
    items.filter((o) => !shown.has(o.id)),
    "newest",
  );
  const relevantNewest = newestPool.filter((o) => (o.match.scorePercent ?? 0) >= 60);
  const newest = (relevantNewest.length >= 3 ? relevantNewest : newestPool).slice(0, 4);
  const scored = items.some((o) => o.match.scorePercent != null);
  const fullName = profile.full_name?.trim() || "Mahasiswa";

  return (
    <>
      <header className="mb-8">
        <h1 className="text-title font-semibold">Halo, {fullName}</h1>
        <p className="mt-1 text-muted">
          {profile.major} · semester {profile.semester}. Ini peluang yang paling cocok untukmu hari ini.
        </p>
        <div className="mt-3 grid gap-2">
          {welcome && <p className="rounded-inner bg-ok-soft px-3 py-2 text-sm text-ok">Profil tersimpan. Ini rekomendasi pertamamu.</p>}
          {noticeMessage && <p className="rounded-inner bg-warn-soft px-3 py-2 text-sm text-warn">{noticeMessage}</p>}
          {!scored && items.length > 0 && (
            <p className="rounded-inner bg-warn-soft px-3 py-2 text-sm text-warn">
              Skor belum bisa dihitung.{" "}
              <Link href="/profile/edit" className="font-semibold underline">
                Lengkapi minat atau keahlian
              </Link>
              .
            </p>
          )}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:mt-6 sm:gap-3">
          <Stat label="Peluang aktif" value={totalActive} href="/explore?mode=all" />
          <Stat label={`Baru ${NEW_WINDOW_DAYS} hari`} value={newCount} href="/explore?mode=all&sort=newest" />
          <Stat label="Tutup ≤ 7 hari" value={closingAll.length} href={`/explore?mode=all&deadline=${CLOSING_SOON_DAYS}&sort=deadline`} />
        </div>
      </header>

      {items.length === 0 ? (
        <EmptyState
          Icon={InboxIcon}
          title="Belum ada peluang aktif"
          body="Data baru dikumpulkan berkala dari sumber publik. Cek lagi nanti atau jelajahi kategori lain."
          action={<Link href="/explore?mode=all" className="btn btn-secondary">Buka Jelajah</Link>}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-8 lg:gap-x-10">
          <div className="order-3 min-w-0 lg:order-none lg:col-start-2 lg:row-start-1">
            <ClosingSoon items={closingSoon} today={today} />
          </div>
          <div className="order-1 min-w-0 lg:order-none lg:col-start-1 lg:row-span-3 lg:row-start-1">
            <Block title="Untuk Kamu" href="/explore">
              <div className="grid min-w-0 gap-3">
                {forYou.map((o) => (
                  <OpportunityCard key={o.id} opp={o} today={today} href={cardHref(o)} />
                ))}
              </div>
            </Block>
          </div>
          <div className="order-2 min-w-0 lg:order-none lg:col-start-2 lg:row-start-2">
            <ProfileCompletion profile={profile} />
          </div>
          <div className="order-4 min-w-0 lg:order-none lg:col-start-2 lg:row-start-3">
            <Block title="Baru ditambahkan" href="/explore?mode=all&sort=newest">
              {newest.length ? (
                <ul className="divide-y divide-line rounded-outer border border-line bg-raised px-4">
                  {newest.map((o) => (
                    <li key={o.id} className="min-w-0 py-3">
                      <CategoryBadge category={o.category} />
                      <Link href={cardHref(o)} className="mt-1.5 block break-words text-sm font-semibold hover:text-accent">
                        {o.title}
                      </Link>
                      {o.organizer && <p className="truncate text-xs text-muted">{o.organizer}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Semua peluang baru sudah ada di rekomendasi.</p>
              )}
            </Block>
          </div>
        </div>
      )}
    </>
  );
}
