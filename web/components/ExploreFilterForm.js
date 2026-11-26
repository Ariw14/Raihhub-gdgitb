"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Spinner from "./Spinner";

export default function ExploreFilterForm({ children, controls }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function submit(event) {
    event.preventDefault();
    if (pending) return;
    const query = new URLSearchParams(new FormData(event.currentTarget)).toString();
    startTransition(() => router.push(`/explore?${query}`));
  }

  return (
    <Form action="/explore" onSubmit={submit} aria-busy={pending} className="mb-4 grid gap-3 border-y border-line py-4">
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-2 rounded-inner bg-accent px-4 text-sm font-semibold text-page hover:bg-accent-hover disabled:opacity-60"
        >
          {pending && <Spinner />}
          {pending ? "Memuat hasil…" : "Terapkan"}
        </button>
        {controls}
      </div>
    </Form>
  );
}
