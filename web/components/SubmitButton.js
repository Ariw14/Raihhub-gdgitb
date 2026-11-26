"use client";

import { useFormStatus } from "react-dom";
import Spinner from "./Spinner";

export default function SubmitButton({ children, pendingLabel = "Memproses…", className = "", quiet = false }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-inner text-sm transition-colors disabled:opacity-60 ${
        quiet ? "px-3 text-muted hover:bg-surface hover:text-ink" : "bg-accent px-5 font-semibold text-page hover:bg-accent-hover"
      } ${className}`}
    >
      {pending ? <><Spinner />{pendingLabel}</> : children}
    </button>
  );
}
