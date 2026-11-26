import Link from "next/link";
import CategoryBadge from "@/components/CategoryBadge";
import { ArrowRightIcon } from "@/components/Icons";
import ScoringExplainer from "@/components/ScoringExplainer";
import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { getSession } from "@/lib/session";

const CATEGORIES = [
  { key: "magang", description: "Pengalaman kerja selama kuliah, berbayar maupun tidak." },
  { key: "beasiswa", description: "Bantuan biaya kuliah dan program pendanaan studi." },
  { key: "lomba", description: "Kompetisi akademik, teknologi, bisnis, dan bidang lainnya." },
];

const STEPS = [
  ["Isi profil singkat", "Prodi, semester, minat, dan keahlian. Pengalaman dan CV boleh menyusul."],
  ["Lihat daftar Untuk Kamu", "Peluang diurutkan dari yang paling relevan, lengkap dengan alasannya."],
  ["Simpan dan pantau tenggat", "Tandai status lamaran dan cek tautan resmi sebelum mendaftar."],
];

export default async function LandingPage() {
  const session = await getSession();
  const loggedIn = Boolean(session?.user || session?.needsRefresh);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-gutter">
          <Wordmark current />
          <nav aria-label="Navigasi utama" className="flex items-center gap-1 text-sm">
            <a href="#cara-kerja" className="btn btn-quiet hidden px-3 sm:inline-flex">
              Cara kerja
            </a>
            <Link href={loggedIn ? "/home" : "/login"} className="btn btn-quiet px-3 text-accent">
              {loggedIn ? "Dashboard" : "Masuk"}
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main>
        <section aria-labelledby="judul-utama" className="mx-auto grid max-w-6xl gap-10 px-gutter py-section md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-center lg:gap-16">
          <div>
            <h1 id="judul-utama" className="max-w-[14ch] text-display font-semibold text-brand">
              Peluang yang cocok dengan profilmu.
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg text-muted">
              RaihHub mengumpulkan magang, beasiswa, dan kompetisi dari sumber publik, lalu mengurutkannya berdasarkan
              prodi, semester, minat, dan keahlianmu.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={loggedIn ? "/home" : "/register"} className="btn btn-primary px-5">
                {loggedIn ? "Lihat rekomendasi" : "Buat akun gratis"}
                <ArrowRightIcon width={16} height={16} />
              </Link>
              {!loggedIn && (
                <Link href="/login" className="btn btn-secondary px-5">
                  Masuk
                </Link>
              )}
            </div>
          </div>

          <ul aria-label="Kategori peluang" className="grid gap-3">
            {CATEGORIES.map(({ key, description }) => (
              <li key={key}>
                <Link
                  href={`/explore?mode=all&category=${key}`}
                  className="group flex items-center justify-between gap-4 rounded-outer border border-line bg-raised p-5 transition-colors hover:border-line-strong"
                >
                  <div>
                    <CategoryBadge category={key} />
                    <p className="mt-2 text-sm text-muted">{description}</p>
                  </div>
                  <ArrowRightIcon className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="cara-kerja" aria-labelledby="judul-cara-kerja" className="bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-gutter py-section md:grid-cols-2 lg:gap-16">
            <div>
              <h2 id="judul-cara-kerja" className="text-title font-semibold">
                Cara kerja
              </h2>
              <ol className="mt-6 grid gap-5">
                {STEPS.map(([title, body], i) => (
                  <li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                    <span aria-hidden="true" className="tabular grid size-8 place-items-center rounded-full bg-raised text-sm font-semibold text-accent">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold">{title}</h3>
                      <p className="mt-0.5 text-sm text-muted">{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-outer border border-line bg-raised p-6">
              <ScoringExplainer heading="h3" hint={false} />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-gutter py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <Wordmark />
          <p className="max-w-[60ch]">
            Data dikumpulkan otomatis dari sumber publik dan tidak diverifikasi. Selalu cek ulang di situs resmi
            penyelenggara.
          </p>
        </div>
      </footer>
    </div>
  );
}
