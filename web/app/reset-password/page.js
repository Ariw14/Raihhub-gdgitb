import AuthLayout from "@/components/AuthLayout";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import Link from "next/link";
import { cookies } from "next/headers";
import { INVALID_RESET_LINK, RESET_PATH, recoveryCookieName } from "@/lib/recovery";

export const metadata = { title: "Atur ulang kata sandi" };

export default async function ResetPasswordPage({ searchParams }) {
  const { token_hash, flow } = await searchParams;
  const tokenHash = typeof token_hash === "string" ? token_hash.trim() : "";
  const cookieName = recoveryCookieName(flow);
  const hasRecoverySession = cookieName && (await cookies()).has(cookieName);

  return (
    <AuthLayout
      title="Atur ulang kata sandi"
      subtitle="Buat kata sandi baru untuk akun RaihHub kamu."
    >
      {hasRecoverySession ? (
        <ResetPasswordForm flow={flow} />
      ) : tokenHash ? (
        <form method="POST" action={`${RESET_PATH}/verify`} className="grid gap-4">
          <input type="hidden" name="token_hash" value={tokenHash} />
          <p className="text-sm text-muted">
            Klik tombol di bawah untuk memverifikasi tautan reset kata sandi kamu.
          </p>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-inner bg-accent px-5 text-sm font-semibold text-page hover:bg-accent-hover"
          >
            Lanjutkan reset kata sandi
          </button>
          <Link href="/login" className="text-center text-sm text-accent hover:underline">
            Kembali ke halaman masuk
          </Link>
        </form>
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
