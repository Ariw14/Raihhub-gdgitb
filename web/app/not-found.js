import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <h1 className="mb-2 text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mb-6 text-muted">Peluang ini mungkin sudah dihapus dari sumbernya.</p>
      <Link href="/explore" className="font-semibold text-accent hover:text-accent-hover">
        Kembali ke Explore
      </Link>
    </main>
  );
}
