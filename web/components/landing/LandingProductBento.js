"use client";

import { useState } from "react";
import CategoryBadge from "@/components/CategoryBadge";
import { CheckIcon, ClockIcon } from "@/components/Icons";
import { PARAMETER_LABELS } from "@/lib/constants.mjs";
import { PARAMETER_WEIGHTS } from "@/lib/domain/relevance.mjs";
import { MotionReveal } from "./LandingMotion";

const CV_SKILLS = ["Python", "SQL", "Analisis Data", "Excel", "Figma"];
const CV_DOMAINS = ["Data & AI", "Teknologi Informasi", "Desain"];

const DEADLINE_SAMPLES = [
  {
    id: "dl-1",
    category: "magang",
    title: "Magang Analis Data",
    badge: "Tutup 4 hari lagi",
    urgent: true,
    score: "92%",
  },
  {
    id: "dl-2",
    category: "beasiswa",
    title: "Beasiswa Prestasi Akademik",
    badge: "Aktif · 19 hari lagi",
    urgent: false,
    score: "84%",
  },
];

const WORKFLOW_PILLARS = [
  {
    title: "Profil singkat atau unggah CV",
    copy: "Isi prodi, semester, minat, dan keahlian sekali, atau biarkan parser membaca CV PDF secara privat.",
  },
  {
    title: "Skor transparan lima faktor",
    copy: "Setiap peluang dinilai dari kecocokan minat, keahlian, prodi, semester, dan pengalaman tanpa menyembunyikan bidang lain.",
  },
  {
    title: "Daftar di situs resmi penyelenggara",
    copy: "Simpan peluang pilihan, bandingkan manfaatnya, lalu langsung menuju tautan pendaftaran resmi.",
  },
];

export default function LandingProductBento() {
  const [showParsed, setShowParsed] = useState(true);

  return (
    <section id="keunggulan" aria-labelledby="judul-keunggulan" className="bg-page">
      <div className="mx-auto max-w-6xl px-gutter py-24 sm:py-32">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <MotionReveal className="lg:col-span-7">
            <h2
              id="judul-keunggulan"
              className="font-display max-w-[16ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink"
            >
              Dirancang untuk mengambil keputusan cepat.
            </h2>
          </MotionReveal>
          <MotionReveal delay={0.08} className="lg:col-span-5">
            <p className="max-w-[44ch] text-base text-muted">
              Bukan sekadar daftar tautan. Setiap bagian antarmuka membantu kamu memahami kelayakan dan tenggat dalam hitungan detik.
            </p>
          </MotionReveal>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <MotionReveal className="flex flex-col justify-between rounded-outer bg-surface p-6 sm:p-8 lg:col-span-7">
            <div>
              <h3 className="font-display text-2xl font-bold text-ink">
                Unggah CV sekali, keahlian terbaca otomatis.
              </h3>
              <p className="mt-2.5 max-w-[48ch] text-sm leading-relaxed text-muted sm:text-base">
                File CV disimpan privat per akun dan diekstrak menjadi daftar keahlian serta bidang minat untuk mempertajam rekomendasi.
              </p>
            </div>

            <div data-ui="cv-preview" className="mt-7 rounded-outer border border-line bg-raised p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">CV_Mahasiswa_Semester6.pdf</p>
                  <p className="text-xs text-muted">Privat · Terverifikasi PDF ≤ 2 MB</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowParsed((v) => !v)}
                  className="btn btn-secondary min-h-9 px-3 text-xs"
                >
                  {showParsed ? "Lihat ringkasan bidang" : "Lihat keahlian terbaca"}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(showParsed ? CV_SKILLS : CV_DOMAINS).map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent"
                  >
                    <CheckIcon width={13} height={13} />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </MotionReveal>

          <MotionReveal delay={0.08} className="flex flex-col justify-between rounded-outer bg-surface p-6 sm:p-8 lg:col-span-5">
            <div>
              <h3 className="font-display text-2xl font-bold text-ink">
                Pantau tenggat & bandingkan berdampingan.
              </h3>
              <p className="mt-2.5 max-w-[42ch] text-sm leading-relaxed text-muted sm:text-base">
                Tandai peluang yang diminati, lihat pengingat tenggat terdekat, dan bandingkan syarat hingga tiga peluang sekaligus.
              </p>
            </div>

            <div data-ui="deadline-compare-preview" className="mt-7 grid gap-2.5">
              {DEADLINE_SAMPLES.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-outer border border-line bg-raised p-4"
                >
                  <div className="min-w-0">
                    <CategoryBadge category={item.category} />
                    <p className="font-display mt-1.5 truncate text-sm font-bold text-ink">
                      {item.title}
                    </p>
                    <p
                      className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                        item.urgent ? "text-warn" : "text-ok"
                      }`}
                    >
                      <ClockIcon width={13} height={13} />
                      {item.badge}
                    </p>
                  </div>
                  <span className="tabular font-display shrink-0 text-xl font-bold text-accent">
                    {item.score}
                  </span>
                </div>
              ))}
            </div>
          </MotionReveal>

          <MotionReveal delay={0.12} className="rounded-outer bg-surface p-6 sm:p-8 lg:col-span-12">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <h3 className="font-display text-2xl font-bold text-ink">
                  Bobot transparan dari profil hingga pendaftaran.
                </h3>
                <p className="mt-2.5 max-w-[42ch] text-sm leading-relaxed text-muted sm:text-base">
                  Tidak ada kotak hitam: faktor tanpa data otomatis dinormalisasi agar mahasiswa baru tidak dirugikan.
                </p>

                <dl data-ui="weights-preview" className="mt-6 grid gap-2.5 rounded-outer border border-line bg-raised p-4">
                  {Object.entries(PARAMETER_WEIGHTS).map(([key, weight]) => (
                    <div key={key} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-xs">
                      <dt className="font-medium text-muted">{PARAMETER_LABELS[key]}</dt>
                      <dd className="meter" aria-hidden="true">
                        <span style={{ transform: `scaleX(${weight})` }} />
                      </dd>
                      <dd className="tabular text-right font-semibold text-ink">
                        {Math.round(weight * 100)}%
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <ol className="grid gap-6 lg:col-span-7 lg:pl-4">
                {WORKFLOW_PILLARS.map((step) => (
                  <li key={step.title} className="rounded-outer bg-raised p-5 sm:p-6">
                    <h4 className="font-display text-lg font-bold text-ink">{step.title}</h4>
                    <p className="mt-1.5 max-w-[54ch] text-sm leading-relaxed text-muted sm:text-base">
                      {step.copy}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}

