import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/data";
import { userClient } from "@/lib/supabase";

export async function GET() {
  const { session, profile } = await requireProfile("/profile/cv");
  const expectedPath = `${session.user.id}/cv.pdf`;
  if (profile.cv_path !== expectedPath) notFound();

  const { data, error } = await userClient(session.accessToken)
    .storage.from("cv")
    .createSignedUrl(expectedPath, 60);
  if (error || !data?.signedUrl) notFound();

  return NextResponse.redirect(data.signedUrl, {
    status: 307,
    headers: { "Cache-Control": "private, no-store" },
  });
}
