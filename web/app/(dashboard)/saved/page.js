import Link from "next/link";
import OpportunityCard from "@/components/OpportunityCard";
import { getDashboardFeed } from "@/lib/data";

export const metadata = { title: "Tersimpan" };

export default async function SavedPage() {
  const { items, today } = await getDashboardFeed("/saved", { savedOnly: true });

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Peluang tersimpan</h1>
      <p className="mb-4 text-sm text-muted">
        Peluang yang tenggatnya sudah lewat tetap ada di sini dengan label Expired.
      </p>
      {items.length === 0 ? (
        <div className="border-y border-line py-10 text-sm text-muted">
          <p className="mb-2">Belum ada peluang yang disimpan.</p>
          <Link href="/explore" className="font-semibold text-accent hover:text-accent-hover">
            Cari peluang di Explore
          </Link>
        </div>
      ) : (
        <div className="max-w-3xl border-t border-line">
          {items.map((o) => (
            <OpportunityCard key={o.id} opp={o} today={today} href={`/opportunities/${o.id}`} />
          ))}
        </div>
      )}
    </>
  );
}
