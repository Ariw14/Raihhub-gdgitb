"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { forgotPassword } from "@/app/actions/auth";
import { RECOVERY_TAB_CHANNEL } from "@/lib/recovery-tab";
import SubmitButton from "./SubmitButton";

export default function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, {});

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;

    const channel = new BroadcastChannel(RECOVERY_TAB_CHANNEL);
    channel.onmessage = ({ data }) => {
      if (data?.type !== "reset-ready" || typeof data.flow !== "string") return;

      channel.onmessage = null;
      channel.postMessage({ type: "reset-accepted", flow: data.flow });
      window.focus();
      window.location.replace(`/reset-password?flow=${encodeURIComponent(data.flow)}`);
    };
    channel.postMessage({ type: "forgot-ready" });

    return () => channel.close();
  }, []);

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        <span>
          Email <span className="text-err">*</span>
        </span>

        <input
          name="email"
          type="email"
          autoComplete="email"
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

      <SubmitButton pendingLabel="Mengirim…">
        Kirim link reset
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
