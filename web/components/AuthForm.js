"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";

const LAST_EMAIL_KEY = "raihhub-last-email";
import { login, register } from "@/app/actions/auth";
import SubmitButton from "./SubmitButton";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

export default function AuthForm({ mode, next = "", google = false }) {
  const isRegister = mode === "register";
  const [state, action] = useActionState(isRegister ? register : login, {});
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  // Setelah keluar, email terakhir sudah terisi; cukup ketik kata sandi.
  useEffect(() => {
    if (isRegister) return;
    try {
      const saved = localStorage.getItem(LAST_EMAIL_KEY);
      if (saved) setEmail((current) => current || saved);
    } catch {}
  }, [isRegister]);
  const rememberEmail = () => {
    try {
      if (email.trim()) localStorage.setItem(LAST_EMAIL_KEY, email.trim().toLowerCase());
    } catch {}
  };
  const [showPassword, setShowPassword] = useState(false);

  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <form action={action} onSubmit={rememberEmail} className="grid gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      {isRegister && (
        <label className="grid gap-1.5 text-sm font-medium">
          Nama lengkap
          <input
            name="full_name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
            className="field"
            aria-describedby="auth-status"
            aria-invalid={Boolean(state?.error) || undefined}
          />
        </label>
      )}
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          className="field"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Kata sandi
        <div className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            minLength={8}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            className="field pr-20"
            aria-describedby="auth-status"
            aria-invalid={Boolean(state?.error) || undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
            className="absolute right-1 top-1/2 inline-flex min-h-8 -translate-y-1/2 items-center rounded-inner px-2.5 text-xs font-medium text-muted hover:bg-surface hover:text-ink"
          >
            {showPassword ? "Tutup" : "Lihat"}
          </button>
        </div>
        {isRegister && <span className="text-xs font-normal text-muted">Minimal 8 karakter.</span>}
      </label>

      {!isRegister && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex min-h-tap cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" name="remember" defaultChecked className="size-4 accent-[var(--accent)]" />
            Tetap masuk selama 30 hari
          </label>
          <Link href="/login/forgot-password" className="text-sm font-medium text-accent hover:underline">
            Lupa kata sandi?
          </Link>
        </div>
      )}

      <p id="auth-status" role="status" aria-live="polite" className="min-h-5 text-sm">
        {state?.error && <span className="text-err">{state.error}</span>}
        {state?.notice && <span className="text-ok">{state.notice}</span>}
      </p>

      <SubmitButton pendingLabel={isRegister ? "Membuat akun…" : "Masuk…"}>
        {isRegister ? "Buat akun" : "Masuk"}
      </SubmitButton>

      {google && (
        <>
          <div className="flex items-center gap-3 text-xs text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            atau
            <span className="h-px flex-1 bg-line" />
          </div>
          {/* Link biasa (bukan form) agar redirect OAuth berjalan penuh lewat route handler. */}
          <a href={`/auth/google${nextQuery}`} className="btn btn-secondary w-full">
            <GoogleMark />
            {isRegister ? "Daftar dengan Google" : "Masuk dengan Google"}
          </a>
        </>
      )}

      <p className="text-sm text-muted">
        {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link
          href={isRegister ? `/login${nextQuery}` : `/register${nextQuery}`}
          className="font-semibold text-accent hover:text-accent-hover"
        >
          {isRegister ? "Masuk" : "Daftar"}
        </Link>
      </p>
    </form>
  );
}
