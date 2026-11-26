import Link from "next/link";
import ProfileForm from "@/components/ProfileForm";
import { ArrowLeftIcon } from "@/components/Icons";
import { requireProfile } from "@/lib/data";

export const metadata = { title: "Edit profil" };

export default async function EditProfilePage() {
  const { profile } = await requireProfile("/profile/edit");
  return (
    <>
      <div className="max-w-2xl">
        <Link href="/profile" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeftIcon width={16} height={16} /> Profil
        </Link>
        <h1 className="mb-2 text-2xl font-semibold">Edit profil</h1>
        <ProfileForm initial={profile} mode="edit" hasCv={Boolean(profile.cv_path)} />
      </div>
    </>
  );
}
