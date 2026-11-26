import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/data";
import { userClient } from "@/lib/supabase";

export async function GET() {
  const { session, profile } = await requireProfile("/profile/cv");
  const path = profile.cv_path;
  if (!path?.startsWith(`${session.user.id}/`)) notFound();

  const { data, error } = await userClient(session.accessToken)
    .storage.from("cv").createSignedUrl(path, 60);
  if (error || !data?.signedUrl) notFound();
  redirect(data.signedUrl);
}
