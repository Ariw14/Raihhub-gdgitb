"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, register } from "@/app/actions/auth";
import SubmitButton from "./SubmitButton";

export default function AuthForm({ mode, next = "" }) {
  const isRegister = mode === "register";
  const [state, action] = useActionState(isRegister ? register : login, {});
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <form action={action} className="grid gap-4" noValidate>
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
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-inner px-2 py-1 text-xs font-medium text-muted hover:bg-surface hover:text-ink"
          >
            {showPassword ? "Tutup" : "Lihat"}
          </button>
        </div>
        {isRegister && <span className="text-xs font-normal text-muted">Minimal 8 karakter.</span>}
      </label>

      {!isRegister && (
        <Link
          href="/login/forgot-password"
          className="text-sm text-accent hover:underline"
        >
          Lupa password?
        </Link>
      )}

      <p role="status" aria-live="polite" className="min-h-5 text-sm">
        {state?.error && <span className="text-err">{state.error}</span>}
        {state?.notice && <span className="text-ok">{state.notice}</span>}
      </p>

      <SubmitButton pendingLabel={isRegister ? "Membuat akun…" : "Masuk…"}>
        {isRegister ? "Buat akun" : "Masuk"}
      </SubmitButton>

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
