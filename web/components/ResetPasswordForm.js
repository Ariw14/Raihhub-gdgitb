"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { resetPassword } from "@/app/actions/auth";
import { RECOVERY_TAB_CHANNEL } from "@/lib/recovery-tab";
import SubmitButton from "./SubmitButton";

export default function ResetPasswordForm({ flow }) {
  const [state, action] = useActionState(resetPassword, {});

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;

    const channel = new BroadcastChannel(RECOVERY_TAB_CHANNEL);
    const announce = () => channel.postMessage({ type: "reset-ready", flow });
    channel.onmessage = ({ data }) => {
      if (data?.type === "forgot-ready") announce();
      if (data?.type === "reset-accepted" && data.flow === flow) {
        channel.onmessage = null;
        window.close();
      }
    };
    announce();

    const timeout = window.setTimeout(() => channel.close(), 10_000);
    return () => {
      window.clearTimeout(timeout);
      channel.close();
    };
  }, [flow]);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="flow" value={flow} />
      <label className="grid gap-1.5 text-sm font-medium">
        <span>
          Kata sandi baru <span className="text-err">*</span>
        </span>

        <input
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
          className="field"
        />

        <span className="text-xs font-normal text-muted">
          Minimal 8 karakter.
        </span>
      </label>

      <label className="grid gap-1.5 text-sm font-medium">
        <span>
          Konfirmasi kata sandi <span className="text-err">*</span>
        </span>

        <input
          name="confirm_password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
          className="field"
        />
      </label>

      <p role="status" aria-live="polite" className="min-h-5 text-sm">
        {state?.error && (
          <span className="text-err">{state.error}</span>
        )}
        {state?.notice && (
          <span className="text-ok">{state.notice}</span>
        )}
      </p>

      <SubmitButton pendingLabel="Menyimpan…">
        Ubah kata sandi
      </SubmitButton>

      <Link
        href="/login"
        className="text-center text-sm font-semibold text-accent hover:underline"
      >
        Kembali ke halaman masuk
      </Link>
    </form>
  );
}
