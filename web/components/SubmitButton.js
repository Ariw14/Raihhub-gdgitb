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
      className={`btn ${quiet ? "btn-quiet" : "btn-primary"} ${className}`}
    >
      {pending ? <><Spinner />{pendingLabel}</> : children}
    </button>
  );
}
