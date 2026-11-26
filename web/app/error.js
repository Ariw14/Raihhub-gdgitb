"use client";

import Link from "next/link";
import { useTransition } from "react";
import Spinner from "@/components/Spinner";

export default function ErrorPage({ reset }) {
  const [pending, startTransition] = useTransition();
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <h1 className="mb-2 text-2xl font-semibold">Terjadi kesalahan</h1>
      <p className="mb-6 text-muted">
        Halaman belum berhasil dimuat saat ini. Periksa koneksi internet kamu lalu coba muat ulang.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => startTransition(reset)}
          disabled={pending}
          aria-busy={pending}
          className="inline-flex h-10 items-center gap-2 rounded-inner bg-accent px-5 text-sm font-semibold text-page hover:bg-accent-hover disabled:opacity-60"
        >
          {pending && <Spinner />}
          {pending ? "Memuat ulang…" : "Coba lagi"}
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-inner border border-line-strong px-5 text-sm font-medium hover:border-accent hover:text-accent"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
