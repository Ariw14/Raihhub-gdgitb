import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import OpportunityDetail from "@/components/OpportunityDetail";
import { ArrowLeftIcon } from "@/components/Icons";
import { getDashboardFeed, logView } from "@/lib/data";

const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const metadata = { title: "Detail peluang" };

export default async function OpportunityPage({ params }) {
  const { id } = await params;
  if (!UUID_RE.test(id || "")) notFound();
  const { session, selected: opp, today } = await getDashboardFeed(`/opportunities/${id}`, {
    selectedId: id,
    detailOnly: true,
  });
  if (!opp) notFound();
  after(() => logView(session.accessToken, session.user.id, opp.id));

  return (
    <>
      <div className="max-w-3xl">
        <Link href="/explore" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeftIcon width={16} height={16} /> Explore
        </Link>
        <OpportunityDetail opp={opp} today={today} />
      </div>
    </>
  );
}
