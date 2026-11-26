"use client";

import { useLinkStatus } from "next/link";
import Spinner from "./Spinner";

export default function LinkPending({ className = "inline-flex ms-2 align-middle" }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;

  return (
    <span role="status" className={className}>
      <Spinner className="size-3" />
      <span className="sr-only">Memuat halaman…</span>
    </span>
  );
}
