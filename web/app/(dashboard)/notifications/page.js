import Link from "next/link";
import { after } from "next/server";
import CategoryBadge from "@/components/CategoryBadge";
import EmptyState from "@/components/EmptyState";
import { DeadlineText } from "@/components/OpportunityCard";
import { formatShortDate } from "@/components/StatusBadge";
import { BellIcon, ClockIcon, StarIcon } from "@/components/Icons";
import { getDashboardFeed, markNotificationsSeen } from "@/lib/data";
import { daysUntil } from "@/lib/domain/deadline.mjs";
import { sortOpportunities } from "@/lib/domain/explore.mjs";

export const metadata = { title: "Notifikasi" };

const FALLBACK_DAYS = 7;
const RELEVANT_MIN = 60;
const REMIND_DAYS = 3;

function Item({ o, today, Icon, tone, reason }) {
  return (
    <li className="flex gap-3 rounded-outer border border-line bg-raised p-4">
      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${tone}`}>
        <Icon width={16} height={16} />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted">{reason}</p>
        <Link href={`/opportunities/${o.id}`} className="mt-0.5 block font-semibold hover:text-accent">
          {o.title}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <CategoryBadge category={o.category} />
          <DeadlineText opp={o} today={today} />
        </div>
      </div>
    </li>
  );
}

export default async function NotificationsPage() {
  const { session, profile, items, today, features } = await getDashboardFeed("/notifications");
  const seenAt = features.notifications ? profile.notifications_seen_at : null;
  const since = seenAt ? new Date(seenAt) : new Date(Date.parse(`${today}T00:00:00Z`) - FALLBACK_DAYS * 864e5);
  const foundAt = (o) => new Date(o.scraped_at || o.updated_at || 0);

  const reminders = sortOpportunities(
    items.filter((o) => {
      const d = daysUntil(o.deadline, today);
      return o.saved && d !== null && d >= 0 && d <= REMIND_DAYS;
    }),
    "deadline",
  );
  const fresh = sortOpportunities(
    items.filter((o) => foundAt(o) > since && (o.match?.scorePercent ?? 0) >= RELEVANT_MIN),
    "relevance",
  ).slice(0, 20);

  if (features.notifications) after(() => markNotificationsSeen(session.accessToken, session.user.id));

  return (
    <>
      <header className="mb-6">
        <h1 className="text-title font-semibold">Notifikasi</h1>
        <p className="mt-1 text-muted">
          {seenAt ? `Sejak kunjungan terakhir (${formatShortDate(seenAt)}).` : `Dari ${FALLBACK_DAYS} hari terakhir.`}
        </p>
      </header>

      {reminders.length === 0 && fresh.length === 0 ? (
        <EmptyState
          Icon={BellIcon}
          title="Belum ada kabar baru"
          body="Kami memberi tahu di sini saat ada peluang relevan yang baru ditemukan atau tenggat peluang tersimpanmu hampir tiba."
          action={<Link href="/explore" className="btn btn-secondary">Jelajahi peluang</Link>}
        />
      ) : (
        <div className="grid max-w-3xl gap-8">
          {reminders.length > 0 && (
            <section aria-labelledby="pengingat">
              <h2 id="pengingat" className="mb-3 text-heading font-semibold">Pengingat tenggat</h2>
              <ul className="grid gap-3">
                {reminders.map((o) => (
                  <Item key={o.id} o={o} today={today} Icon={ClockIcon} tone="bg-warn-soft text-warn" reason={`Tersimpan · tutup ≤ ${REMIND_DAYS} hari`} />
                ))}
              </ul>
            </section>
          )}
          {fresh.length > 0 && (
            <section aria-labelledby="baru">
              <h2 id="baru" className="mb-3 text-heading font-semibold">Peluang baru yang relevan</h2>
              <ul className="grid gap-3">
                {fresh.map((o) => (
                  <Item
                    key={o.id}
                    o={o}
                    today={today}
                    Icon={StarIcon}
                    tone="bg-accent-soft text-accent"
                    reason={`Skor ${Math.round(o.match.scorePercent)}% · ditemukan ${formatShortDate(o.scraped_at || o.updated_at)}`}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
