import Link from "next/link";
import { ArrowLeftIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";
import { CATEGORY_LABELS } from "@/lib/constants.mjs";
import { getSession } from "@/lib/session";

const CATEGORIES = [
  { key: "beasiswa", description: "Bantuan biaya kuliah dan program pendanaan studi." },
  { key: "magang", description: "Pengalaman kerja selama kuliah." },
  { key: "lomba", description: "Lomba akademik, teknologi, dan bidang lainnya." },
];

const STEPS = [
  {
    title: "Isi profil singkat",
    body: "Program studi, semester, minat, dan keahlian. Pengalaman dan CV boleh menyusul.",
  },
  {
    title: "Lihat daftar Untuk Kamu",
    body: "Peluang diurutkan dari yang paling relevan, lengkap dengan alasan singkat mengapa muncul.",
  },
  {
    title: "Cek tenggat dan tautan resmi",
    body: "Baca persyaratan dan cek batas waktunya sebelum mendaftar di situs penyelenggara.",
  },
];

export default async function LandingPage() {
  const session = await getSession();
  const loggedIn = Boolean(session?.user || session?.needsRefresh);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link href="/" aria-current="page" className="text-lg font-bold tracking-tight">
            Raih<span className="text-accent">Hub</span>
          </Link>
          <nav aria-label="Navigasi utama" className="flex items-center gap-2 text-sm sm:gap-6">
            <a href="#cara-kerja" className="text-muted hover:text-accent">Cara kerja</a>
            {loggedIn ? (
              <Link href="/home" className="font-semibold text-accent hover:underline">
                Dashboard
              </Link>
            ) : (
              <Link href="/login" className="font-semibold text-accent hover:underline">
                Masuk
              </Link>
            )}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-12 sm:px-8 sm:pb-20">
        <section aria-labelledby="judul-utama" className="grid gap-10 py-12 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-center md:gap-10 md:py-20 lg:gap-16 lg:py-24">
          <div>
            <h1 id="judul-utama" className="max-w-xl text-[2.625rem] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Temukan peluang yang sesuai dengan <span className="text-accent">profil kuliahmu.</span>
            </h1>
            <p className="mt-5 max-w-[45ch] text-base text-muted sm:text-lg">
              RaihHub mengurutkan beasiswa, magang, dan kompetisi berdasarkan prodi, semester, dan minatmu.
            </p>
            <Link href={loggedIn ? "/home" : "/register"} className="mt-7 inline-flex min-h-11 items-center gap-3 rounded-inner bg-accent px-5 py-2.5 text-sm font-semibold text-page hover:bg-accent-hover">
              {loggedIn ? "Lihat rekomendasi" : "Buat akun"}
              <ArrowLeftIcon className="rotate-180" width={16} height={16} />
            </Link>
          </div>

          <div className="border-t-2 border-accent bg-accent-soft px-5 pb-2 pt-5 sm:px-7 sm:pt-6">
            <h2 className="text-lg font-semibold">Jelajahi kategori</h2>
            <ul className="mt-2 divide-y divide-accent/15">
              {CATEGORIES.map(({ key, description }) => (
                <li key={key}>
                  <Link href={`/explore?mode=all&category=${key}`} className="group flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <span className="font-semibold group-hover:text-accent group-hover:underline">{CATEGORY_LABELS[key]}</span>
                      <p className="mt-0.5 text-sm text-muted">{description}</p>
                    </div>
                    <ArrowLeftIcon className="shrink-0 rotate-180 text-accent" width={17} height={17} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="cara-kerja" className="border-t border-line pt-7 sm:pt-9">
          <h2 id="cara-kerja" className="mb-4 text-2xl font-semibold">
            Cara kerja
          </h2>
          <ol className="grid list-decimal gap-4 pl-5 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((step) => (
              <li key={step.title} className="pl-1 marker:text-sm marker:font-semibold marker:text-accent">
                <h3 className="mb-1 font-semibold">{step.title}</h3>
                <p className="text-sm text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
