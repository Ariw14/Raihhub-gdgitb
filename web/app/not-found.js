import Link from "next/link";
import Wordmark from "@/components/Wordmark";

export default function NotFound() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-gutter">
          <Wordmark />
        </div>
      </header>
      <main className="mx-auto max-w-xl px-gutter py-section">
        <h1 className="mb-2 text-title font-semibold">Halaman tidak ditemukan</h1>
        <p className="mb-6 text-muted">Tautannya mungkin salah, atau peluang ini sudah dihapus dari sumbernya.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/explore" className="btn btn-primary">
            Buka Jelajah
          </Link>
          <Link href="/" className="btn btn-secondary">
            Ke beranda
          </Link>
        </div>
      </main>
    </div>
  );
}
