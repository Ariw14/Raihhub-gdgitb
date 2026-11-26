"use client";

import Link from "next/link";
import { useTransition } from "react";
import Spinner from "@/components/Spinner";

/** Dipakai root dan (dashboard): di dashboard tampil di dalam shell, navigasi tetap ada. */
export default function ErrorPage({ reset }) {
  const [pending, startTransition] = useTransition();
  return (
    <div role="alert" className="mx-auto max-w-xl px-gutter py-section">
      <h1 className="mb-2 text-title font-semibold">Halaman gagal dimuat</h1>
      <p className="mb-6 text-muted">Periksa koneksi internet kamu, lalu coba lagi.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => startTransition(reset)}
          disabled={pending}
          aria-busy={pending}
          className="btn btn-primary"
        >
          {pending && <Spinner />}
          {pending ? "Memuat ulang…" : "Coba lagi"}
        </button>
        <Link href="/" className="btn btn-secondary">
          Ke beranda
        </Link>
      </div>
    </div>
  );
}
