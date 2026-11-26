import AuthLayout from "@/components/AuthLayout";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { INVALID_RESET_LINK, RESET_PATH, recoveryCookieName } from "@/lib/recovery";

export const metadata = { title: "Atur ulang kata sandi" };

export default async function ResetPasswordPage({ searchParams }) {
  const { token_hash, flow } = await searchParams;
  if (typeof token_hash === "string" && token_hash) {
    redirect(`${RESET_PATH}/verify?token_hash=${encodeURIComponent(token_hash)}`);
  }
  const cookieName = recoveryCookieName(flow);
  const hasRecoverySession = cookieName && (await cookies()).has(cookieName);

  return (
    <AuthLayout
      title="Atur ulang kata sandi"
      subtitle="Buat kata sandi baru untuk akun RaihHub kamu."
    >
      {hasRecoverySession ? (
        <ResetPasswordForm flow={flow} />
      ) : (
        <div className="grid gap-4">
          <p className="text-sm text-err">
            {INVALID_RESET_LINK}
          </p>

          <Link
            href="/login/forgot-password"
            className="text-sm font-semibold text-accent hover:underline"
          >
            Minta link reset baru
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
