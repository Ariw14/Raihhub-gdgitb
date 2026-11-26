import Link from "next/link";
import ProfileForm from "@/components/ProfileForm";
import { ArrowLeftIcon } from "@/components/Icons";
import { requireProfile } from "@/lib/data";

export const metadata = { title: "Edit profil" };

export default async function EditProfilePage() {
  const { profile } = await requireProfile("/profile/edit");
  return (
    <>
      <div>
        <Link href="/profile" className="btn btn-quiet -ml-3 mb-3 px-3">
          <ArrowLeftIcon width={16} height={16} /> Profil
        </Link>
        <h1 className="text-title font-semibold">Edit profil</h1>
        <p className="mb-8 mt-1 max-w-[60ch] text-sm text-muted">
          Setiap bagian menjelaskan kontribusinya ke skor relevansi. Data yang kosong tidak dihitung nol.
        </p>
        <ProfileForm initial={profile} mode="edit" hasCv={Boolean(profile.cv_path)} />
      </div>
    </>
  );
}
