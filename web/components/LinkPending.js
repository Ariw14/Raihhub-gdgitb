"use client";

import { useLinkStatus } from "next/link";
import Spinner from "./Spinner";

export default function LinkPending({
  children = null,
  className = "inline-flex ms-2 align-middle",
  spinnerClassName = "size-3",
}) {
  const { pending } = useLinkStatus();
  if (!pending) return children;

  return (
    <span role="status" className={className}>
      <Spinner className={spinnerClassName} />
      <span className="sr-only">Memuat halaman…</span>
    </span>
  );
}
