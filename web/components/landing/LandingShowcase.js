"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { ScrollReveal, ScrollStatement } from "./LandingScroll";

const STATEMENT_PHRASES = [
  "Peluang kuliah tak seharusnya",
  "tersebar di puluhan grup.",
  "Cukup kenali dirimu sekali—",
  "biarkan yang paling tepat",
  "datang lebih dulu.",
];

const CATEGORIES = [
  {
    key: "magang",
    title: "Magang",
    line: "Pengalaman industri yang selaras dengan jurusan dan waktu kuliahmu.",
    surface: "bg-cat-magang-soft",
    accent: "text-cat-magang",
    bar: "bg-cat-magang-dot",
  },
  {
    key: "beasiswa",
    title: "Beasiswa",
    line: "Pendanaan studi yang relevan dengan jenjang dan fokus akademikmu.",
    surface: "bg-cat-beasiswa-soft",
    accent: "text-cat-beasiswa",
    bar: "bg-cat-beasiswa-dot",
  },
  {
    key: "lomba",
    title: "Kompetisi",
    line: "Ajang karya dan prestasi untuk memperkuat portofolio sebelum lulus.",
    surface: "bg-cat-lomba-soft",
    accent: "text-cat-lomba",
    bar: "bg-cat-lomba-dot",
  },
];

const PROMISES = [
  {
    title: "Dipersonalisasi, bukan dibatasi.",
    copy: "Urutan peluang mengikuti profilmu, sementara eksplorasi lintas bidang tetap terbuka penuh.",
  },
  {
    title: "Cukup sekali, lalu terus relevan.",
    copy: "Lengkapi profil singkat atau unggah CV secara privat—rekomendasi ikut menyesuaikan otomatis.",
  },
  {
    title: "Langsung menuju sumber resmi.",
    copy: "Simpan yang menarik, pantau tenggatnya, dan daftar langsung lewat kanal penyelenggara.",
  },
];

export default function LandingShowcase() {
  return (
    <>
      <section aria-label="Pernyataan utama" className="border-y border-line bg-surface/45">
        <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32 lg:py-40">
          <ScrollStatement phrases={STATEMENT_PHRASES} />
        </div>
      </section>

      <section id="peluang" aria-labelledby="judul-peluang" className="border-b border-line">
        <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32">
          <ScrollReveal>
            <h2
              id="judul-peluang"
              className="font-display max-w-[18ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
            >
              Tiga jalur, satu ruang tenang.
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {CATEGORIES.map((item, index) => (
              <ScrollReveal key={item.key} delayMs={index * 90}>
                <Link
                  href={`/explore?mode=all&category=${item.key}`}
                  className="group surface-specular flex h-full flex-col justify-between rounded-outer border border-line bg-raised p-7 transition-transform duration-300 hover:-translate-y-1.5 hover:border-line-strong sm:p-8"
                >
                  <div>
                    <div className={`flex h-28 items-end rounded-inner p-4 ${item.surface}`}>
                      <span className={`h-2 w-12 rounded-full transition-transform duration-300 origin-left group-hover:scale-x-125 ${item.bar}`} />
                    </div>
                    <h3 className={`font-display mt-6 text-2xl font-semibold ${item.accent}`}>{item.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.line}</p>
                  </div>

                  <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                    Lihat {item.title.toLowerCase()}
                    <ArrowRightIcon
                      width={15}
                      height={15}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section id="keunggulan" aria-labelledby="judul-keunggulan" className="border-b border-line">
        <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32">
          <ScrollReveal>
            <h2
              id="judul-keunggulan"
              className="font-display max-w-[18ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
            >
              Dirancang agar kamu fokus melangkah.
            </h2>
          </ScrollReveal>

          <div className="mt-12 divide-y divide-line border-t border-line">
            {PROMISES.map((item, idx) => (
              <ScrollReveal key={item.title} delayMs={idx * 70}>
                <div className="grid gap-4 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-baseline md:gap-12">
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-3xl">
                    {item.title}
                  </h3>
                  <p className="max-w-[44ch] text-base text-muted sm:text-lg">{item.copy}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
