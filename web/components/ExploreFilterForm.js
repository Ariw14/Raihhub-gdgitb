"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Spinner from "./Spinner";

/** Pembungkus tipis: submit GET tanpa param kosong + status pending. Tanpa JS tetap jalan (next/form). */
export default function ExploreFilterForm({ children, controls }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function submit(event) {
    event.preventDefault();
    if (pending) return;
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim() !== "") params.append(key, value.trim());
    }
    const query = params.toString();
    startTransition(() => router.push(`/explore${query ? `?${query}` : ""}`, { scroll: false }));
  }

  return (
    <Form action="/explore" onSubmit={submit} aria-busy={pending} className="grid gap-3">
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending && <Spinner />}
          {pending ? "Memuat hasil…" : "Terapkan filter"}
        </button>
        {controls}
      </div>
    </Form>
  );
}
