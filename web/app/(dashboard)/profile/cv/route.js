import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/data";
import { userClient } from "@/lib/supabase";

const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isOwnCvPath(userId, cvPath) {
  if (typeof cvPath !== "string" || !cvPath.startsWith(`${userId}/`)) return false;
  const file = cvPath.slice(userId.length + 1);
  return file === "cv.pdf" || (file.endsWith(".pdf") && UUID_RE.test(file.slice(0, -4)));
}

export async function GET() {
  const { session, profile } = await requireProfile("/profile/cv");
  if (!isOwnCvPath(session.user.id, profile.cv_path)) notFound();

  const { data, error } = await userClient(session.accessToken)
    .storage.from("cv")
    .createSignedUrl(profile.cv_path, 60);
  if (error || !data?.signedUrl) notFound();

  return NextResponse.redirect(data.signedUrl, {
    status: 307,
    headers: { "Cache-Control": "private, no-store" },
  });
}
