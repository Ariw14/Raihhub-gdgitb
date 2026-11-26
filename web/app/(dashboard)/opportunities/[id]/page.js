import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import OpportunityDetail from "@/components/OpportunityDetail";
import { ArrowLeftIcon } from "@/components/Icons";
import { getDashboardFeed, logView } from "@/lib/data";

export const metadata = { title: "Detail peluang" };

export default async function OpportunityPage({ params }) {
  const { id } = await params;
  const { session, selected: opp, today } = await getDashboardFeed(`/opportunities/${id}`, {
    selectedId: id,
    detailOnly: true,
  });
  if (!opp) notFound();
  after(() => logView(session.accessToken, session.user.id, opp.id));

  return (
    <>
      <Link href="/explore" className="btn btn-quiet -ml-3 mb-4 px-3">
        <ArrowLeftIcon width={16} height={16} /> Jelajah
      </Link>
      <OpportunityDetail opp={opp} today={today} />
    </>
  );
}
