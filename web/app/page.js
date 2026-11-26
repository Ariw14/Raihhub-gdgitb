import Link from "next/link";
import CategoryBadge from "@/components/CategoryBadge";
import { ArrowRightIcon } from "@/components/Icons";
import LandingScoreSimulator from "@/components/LandingScoreSimulator";
import SampleScoreCard from "@/components/SampleScoreCard";
import ScoringExplainer from "@/components/ScoringExplainer";
import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { DOMAIN_LABELS, PARAMETER_LABELS } from "@/lib/constants.mjs";
import { PARAMETER_WEIGHTS, scoreOpportunity } from "@/lib/domain/relevance.mjs";
import { DEFAULT_SAMPLE_PROFILE, SAMPLE_OPPORTUNITIES } from "@/lib/landing-samples.mjs";
import { getSession } from "@/lib/session";

const NAV = [
  ["#simulasi", "Simulasi"],
  ["#kategori", "Kategori"],
  ["#cara-kerja", "Cara kerja"],
  ["#faq", "FAQ"],
];

const CATEGORIES = [
  {
    key: "magang",
    body: "Dicocokkan dengan prodi, semester minimum, dan keahlian yang diminta.",
    criteria: ["Prodi", "Semester", "Keahlian", "Sistem kerja"],
  },
  {
    key: "beasiswa",
    body: "Dicocokkan dengan jenjang, rentang semester, dan pengalaman organisasi.",
    criteria: ["Jenjang", "Semester", "Pengalaman", "Pendanaan"],
  },
  {
    key: "lomba",
    body: "Dicocokkan dengan bidang minat dan keahlian yang relevan dengan tema.",
    criteria: ["Bidang", "Keahlian", "Online/offline", "Hadiah"],
  },
];

const CAPABILITIES = [
  ["Skor yang bisa dijelaskan", "Setiap skor punya rincian lima faktor dan kalimat alasan, bukan angka tanpa konteks."],
  ["Keahlian dari CV", "Unggah CV PDF, keahlian yang terbaca ikut dihitung dan bisa kamu sunting."],
  ["Bandingkan & pantau tenggat", "Bandingkan hingga tiga peluang, tandai status lamaran, dan lihat yang segera tutup."],
];

const STEPS = [
  ["Isi profil singkat", "Prodi, semester, minat, dan keahlian. Pengalaman dan CV boleh menyusul."],
  ["Lihat daftar Untuk Kamu", "Peluang diurutkan dari yang paling relevan, lengkap dengan alasannya."],
  ["Bandingkan dan simpan", "Taruh peluang berdampingan, lalu simpan yang ingin dilamar."],
  ["Pantau tenggat", "Lacak status lamaran dan cek tautan resmi sebelum mendaftar."],
];

const FAQ = [
  [
    "Apakah peluang dengan skor rendah disembunyikan?",
    "Tidak. Skor hanya mengurutkan. Mode Semua di halaman Jelajah menampilkan semua peluang, bukan hanya yang cocok.",
  ],
  [
    "Saya mahasiswa baru tanpa pengalaman. Masih berguna?",
    "Ya. Faktor yang belum diisi tidak dihitung nol, jadi skor bertumpu pada prodi, semester, dan minat yang sudah ada.",
  ],
  [
    "Siapa yang bisa melihat CV saya?",
    "CV disimpan di penyimpanan privat dan hanya dibuka lewat akunmu. Isinya dibaca untuk mengambil keahlian dan ringkasan.",
  ],
  [
    "Dari mana data peluangnya?",
    "Dikumpulkan otomatis dari sumber publik dan tidak diverifikasi RaihHub. Selalu cek ulang di situs resmi penyelenggara.",
  ],
];

const sectionHead = "text-title font-semibold";

export default async function LandingPage() {
  const session = await getSession();
  const loggedIn = Boolean(session?.user || session?.needsRefresh);
  const primaryHref = loggedIn ? "/home" : "/register";
  const primaryLabel = loggedIn ? "Lihat rekomendasi" : "Buat akun gratis";
  const heroSample = SAMPLE_OPPORTUNITIES[0];
  const heroMatch = scoreOpportunity(DEFAULT_SAMPLE_PROFILE, heroSample, { domainLabels: DOMAIN_LABELS });

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-page/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-gutter">
          <Wordmark current />
          <nav aria-label="Navigasi utama" className="flex items-center gap-1 text-sm">
            {NAV.map(([href, label]) => (
              <a key={href} href={href} className="btn btn-quiet hidden px-3 md:inline-flex">
                {label}
              </a>
            ))}
            <Link href={loggedIn ? "/home" : "/login"} className="btn btn-quiet px-3 text-accent">
              {loggedIn ? "Dashboard" : "Masuk"}
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main>
        {/* 1 · Hero + fragmen aplikasi */}
        <section
          aria-labelledby="judul-utama"
          className="mx-auto grid max-w-6xl gap-10 px-gutter py-section md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-center lg:gap-16"
        >
          <div>
            <h1 id="judul-utama" className="max-w-[14ch] text-display font-semibold text-brand">
              Peluang yang cocok dengan profilmu.
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg text-muted">
              Magang, beasiswa, dan kompetisi dari sumber publik, diurutkan berdasarkan prodi, semester, minat, dan
              keahlianmu.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={primaryHref} className="btn btn-primary px-5">
                {primaryLabel}
                <ArrowRightIcon width={16} height={16} />
              </Link>
              <a href="#simulasi" className="btn btn-secondary px-5">
                Coba simulasi skor
              </a>
            </div>
            <ul aria-label="Bobot skor relevansi" className="mt-10 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              {Object.entries(PARAMETER_WEIGHTS).map(([key, weight]) => (
                <li key={key}>
                  {PARAMETER_LABELS[key]}{" "}
                  <span className="tabular font-semibold text-ink">{Math.round(weight * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>

          <figure className="grid gap-2">
            <SampleScoreCard opportunity={heroSample} match={heroMatch} />
            <figcaption className="text-xs text-muted">
              Contoh tampilan: peluang ilustrasi dinilai untuk mahasiswa Teknik Informatika semester{" "}
              {DEFAULT_SAMPLE_PROFILE.semester}.
            </figcaption>
          </figure>
        </section>

        {/* 2 · One live thing */}
        <section id="simulasi" aria-labelledby="judul-simulasi" className="scroll-mt-16 bg-surface">
          <div className="mx-auto max-w-6xl px-gutter py-section">
            <h2 id="judul-simulasi" className={sectionHead}>
              Coba ubah profilnya
            </h2>
            <p className="mb-8 mt-2 max-w-[56ch] text-muted">
              Pilih prodi, semester, minat, dan keahlian. Skor dihitung dengan rumus yang sama seperti di dashboard.
            </p>
            <LandingScoreSimulator />
          </div>
        </section>

        {/* 3 · Kategori + kapabilitas */}
        <section
          id="kategori"
          aria-labelledby="judul-kategori"
          className="mx-auto grid max-w-6xl scroll-mt-16 gap-12 px-gutter py-section lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16"
        >
          <div>
            <h2 id="judul-kategori" className={sectionHead}>
              Tiga jenis peluang, kriteria berbeda
            </h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {CATEGORIES.map(({ key, body, criteria }) => (
                <li key={key}>
                  <Link
                    href={`/explore?mode=all&category=${key}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-5"
                  >
                    <div>
                      <CategoryBadge category={key} />
                      <p className="mt-2 text-sm">{body}</p>
                      <p className="mt-1 text-xs text-muted">{criteria.join(" · ")}</p>
                    </div>
                    <ArrowRightIcon className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={sectionHead}>Yang kamu dapat</h2>
            <dl className="mt-6 grid gap-6">
              {CAPABILITIES.map(([title, body], i) => (
                <div key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3">
                  <span aria-hidden="true" className="tabular pt-0.5 text-sm font-semibold text-accent">
                    0{i + 1}
                  </span>
                  <div>
                    <dt className="font-semibold">{title}</dt>
                    <dd className="mt-1 text-sm text-muted">{body}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 4 · Cara kerja */}
        <section id="cara-kerja" aria-labelledby="judul-cara-kerja" className="scroll-mt-16 bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-gutter py-section md:grid-cols-2 lg:gap-16">
            <div>
              <h2 id="judul-cara-kerja" className={sectionHead}>
                Cara kerja
              </h2>
              <ol className="mt-6 grid gap-5">
                {STEPS.map(([title, body], i) => (
                  <li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                    <span
                      aria-hidden="true"
                      className="tabular grid size-8 place-items-center rounded-full bg-raised text-sm font-semibold text-accent"
                    >
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold">{title}</h3>
                      <p className="mt-0.5 text-sm text-muted">{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-8 border-l-2 border-accent pl-4 text-sm text-muted">
                <span className="font-semibold text-ink">Eksplorasi terbuka.</span> Peluang di luar fokus profilmu tetap
                tampil, dengan keterangan bahwa itu untuk eksplorasi.
              </p>
            </div>
            <div className="rounded-outer border border-line bg-raised p-6">
              <ScoringExplainer heading="h3" hint={false} />
            </div>
          </div>
        </section>

        {/* 5 · FAQ */}
        <section
          id="faq"
          aria-labelledby="judul-faq"
          className="mx-auto grid max-w-6xl scroll-mt-16 gap-8 px-gutter py-section lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16"
        >
          <h2 id="judul-faq" className={sectionHead}>
            Pertanyaan umum
          </h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group">
                <summary className="flex min-h-tap cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none text-muted transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[62ch] pb-4 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 6 · CTA penutup */}
        <section aria-labelledby="judul-cta" className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-gutter py-section md:flex-row md:items-center md:justify-between">
            <div>
              <h2 id="judul-cta" className={sectionHead}>
                Mulai dari profilmu.
              </h2>
              <p className="mt-2 text-muted">Isi profil singkat, lalu daftar Untuk Kamu langsung terurut.</p>
            </div>
            <Link href={primaryHref} className="btn btn-primary self-start px-5 md:self-auto">
              {primaryLabel}
              <ArrowRightIcon width={16} height={16} />
            </Link>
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
