"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { MotionReveal } from "./LandingMotion";

const WORKFLOW_STEPS = [
  {
    index: "01",
    title: "Profil singkat atau unggah CV",
    copy: "Isi prodi, semester, minat, dan keahlian sekali, atau biarkan parser membaca CV PDF secara privat.",
  },
  {
    index: "02",
    title: "Skor transparan lima faktor",
    copy: "Setiap peluang dinilai dari kecocokan minat, keahlian, prodi, semester, dan pengalaman tanpa menyembunyikan bidang lain.",
  },
  {
    index: "03",
    title: "Daftar di situs resmi penyelenggara",
    copy: "Simpan peluang pilihan, bandingkan manfaatnya, lalu langsung menuju tautan pendaftaran resmi.",
  },
];

function readResolvedTheme() {
  if (typeof document === "undefined") return "light";
  const explicit = document.documentElement.dataset.theme;
  if (explicit === "dark" || explicit === "light") return explicit;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function BentoVideo({
  lightWebm,
  lightMp4,
  lightPoster,
  darkWebm,
  darkMp4,
  darkPoster,
  aspectClass,
  label,
  uiName,
}) {
  const [theme, setTheme] = useState("light");
  const [nearView, setNearView] = useState(false);
  const wrapRef = useRef(null);
  const lightRef = useRef(null);
  const darkRef = useRef(null);
  const inViewRef = useRef(false);
  const reduceMotion = useReducedMotion();
  const hasDark = Boolean(darkWebm || darkMp4);

  useEffect(() => {
    if (!hasDark) return;
    const syncTheme = () => {
      const next = readResolvedTheme();
      setTheme((prev) => {
        if (prev !== next) {
          const from = prev === "dark" ? darkRef.current : lightRef.current;
          const to = next === "dark" ? darkRef.current : lightRef.current;
          if (from && to) {
            try {
              to.currentTime = from.currentTime || 0;
            } catch {}
            from.pause();
            if (!reduceMotion && inViewRef.current && !document.hidden) {
              to.play().catch(() => {});
            }
          }
        }
        return next;
      });
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", syncTheme);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", syncTheme);
    };
  }, [hasDark, reduceMotion]);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearView(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "280px 0px" },
    );

    preloadObserver.observe(node);
    return () => preloadObserver.disconnect();
  }, []);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || !nearView) return;

    const syncPlayback = () => {
      const active = hasDark && theme === "dark" ? darkRef.current : lightRef.current;
      const inactive = hasDark && theme === "dark" ? lightRef.current : darkRef.current;
      if (inactive) inactive.pause();
      if (!active) return;
      if (reduceMotion || !inViewRef.current || document.hidden) {
        active.pause();
      } else {
        active.play().catch(() => {});
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inViewRef.current = Boolean(entries[0]?.isIntersecting);
        syncPlayback();
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, [hasDark, theme, reduceMotion, nearView]);

  const showDark = hasDark && theme === "dark";

  return (
    <div
      ref={wrapRef}
      data-ui={uiName}
      className={`relative mt-6 w-full overflow-hidden rounded-inner border border-line bg-white ${aspectClass}`}
    >
      <video
        ref={lightRef}
        src={nearView ? lightWebm : undefined}
        muted
        loop
        playsInline
        preload={nearView && !showDark ? "metadata" : "none"}
        poster={lightPoster}
        onCanPlay={(e) => {
          if (!showDark && !reduceMotion && inViewRef.current && !document.hidden) {
            e.currentTarget.play().catch(() => {});
          }
        }}
        aria-hidden={showDark}
        aria-label={label}
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
          showDark ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      />

      {hasDark && (
        <video
          ref={darkRef}
          src={nearView ? (darkWebm ?? darkMp4) : undefined}
          muted
          loop
          playsInline
          preload={nearView && showDark ? "metadata" : "none"}
          poster={darkPoster}
          onCanPlay={(e) => {
            if (showDark && !reduceMotion && inViewRef.current && !document.hidden) {
              e.currentTarget.play().catch(() => {});
            }
          }}
          aria-hidden={!showDark}
          aria-label={label}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
            showDark ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
      )}
    </div>
  );
}

export default function LandingProductBento() {
  return (
    <section id="keunggulan" aria-labelledby="judul-keunggulan" className="landing-bento-stage border-t border-line/70">
      <div className="mx-auto max-w-6xl px-gutter py-16 sm:py-24 lg:py-32">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <MotionReveal direction="left" className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-muted">
              Cara kerja
            </p>
            <h2
              id="judul-keunggulan"
              className="font-display mt-3 max-w-[16ch] text-[clamp(2rem,1.25rem+2.5vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink"
            >
              Dirancang untuk mengambil keputusan cepat.
            </h2>
          </MotionReveal>
          <MotionReveal direction="right" delay={0.08} className="lg:col-span-5">
            <p className="max-w-[44ch] text-base leading-relaxed text-muted">
              Bukan sekadar daftar tautan. Setiap bagian antarmuka membantu kamu memahami kelayakan dan tenggat dalam hitungan detik.
            </p>
          </MotionReveal>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-12">
          <MotionReveal
            direction="left"
            delay={0.06}
            className="flex flex-col justify-between rounded-outer border border-line bg-raised p-6 sm:p-8 lg:col-span-6"
          >
            <div>
              <p className="tabular text-xs font-medium tracking-[0.12em] uppercase text-muted">
                01 · Ekstraksi CV
              </p>
              <h3 className="font-display mt-2.5 text-2xl font-bold tracking-[-0.02em] text-ink">
                Unggah CV sekali, keahlian terbaca otomatis.
              </h3>
              <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-muted sm:text-base">
                File CV disimpan privat per akun dan diekstrak menjadi daftar keahlian serta bidang minat untuk mempertajam rekomendasi.
              </p>
            </div>

            <BentoVideo
              uiName="cv-preview"
              lightWebm="/videos/bento-unggah-cv-light.webm"
              lightPoster="/images/landing/bento-unggah-cv-light-poster.jpg"
              aspectClass="aspect-[5/4]"
              label="Animasi unggah CV PDF dan ekstraksi otomatis RaihHub"
            />
          </MotionReveal>

          <MotionReveal
            direction="right"
            delay={0.12}
            className="flex flex-col justify-between rounded-outer border border-line bg-raised p-6 sm:p-8 lg:col-span-6"
          >
            <div>
              <p className="tabular text-xs font-medium tracking-[0.12em] uppercase text-muted">
                02 · Tenggat & bandingkan
              </p>
              <h3 className="font-display mt-2.5 text-2xl font-bold tracking-[-0.02em] text-ink">
                Pantau tenggat & bandingkan berdampingan.
              </h3>
              <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-muted sm:text-base">
                Tandai peluang pilihan, pantau pengingat tenggat, dan bandingkan hingga tiga peluang sekaligus.
              </p>
            </div>

            <BentoVideo
              uiName="deadline-compare-preview"
              lightWebm="/videos/bento-scroll-peluang-light.webm?v=2"
              lightPoster="/images/landing/bento-scroll-peluang-light-poster.jpg?v=2"
              aspectClass="aspect-[5/4]"
              label="Animasi daftar peluang dengan pengingat tenggat dan tombol bandingkan"
            />
          </MotionReveal>

          <MotionReveal
            direction="up"
            delay={0.1}
            className="rounded-outer border border-line bg-raised p-6 sm:p-8 lg:col-span-12"
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
              <div className="lg:col-span-6">
                <p className="tabular text-xs font-medium tracking-[0.12em] uppercase text-muted">
                  03 · Skor transparan
                </p>
                <h3 className="font-display mt-2.5 text-2xl font-bold tracking-[-0.02em] text-ink">
                  Bobot transparan dari profil hingga pendaftaran.
                </h3>
                <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-muted sm:text-base">
                  Tidak ada kotak hitam. Faktor tanpa data otomatis dinormalisasi agar mahasiswa baru tidak dirugikan.
                </p>

                <BentoVideo
                  uiName="weights-preview"
                  lightWebm="/videos/bento-skor-bar-light.webm"
                  lightPoster="/images/landing/bento-skor-bar-light-poster.jpg"
                  aspectClass="aspect-[16/10]"
                  label="Animasi lima faktor bobot skor relevansi RaihHub"
                />
              </div>

              <div className="lg:col-span-6 lg:border-l lg:border-line lg:pl-10">
                <ol className="divide-y divide-line">
                  {WORKFLOW_STEPS.map((step) => (
                    <li
                      key={step.index}
                      className="grid gap-2 py-5 first:pt-0 last:pb-0 sm:grid-cols-[2.5rem_minmax(0,1fr)] sm:gap-4"
                    >
                      <span className="tabular font-display text-sm font-semibold text-muted">
                        {step.index}
                      </span>
                      <div>
                        <h4 className="font-display text-lg font-bold tracking-[-0.015em] text-ink">
                          {step.title}
                        </h4>
                        <p className="mt-1 max-w-[54ch] text-sm leading-relaxed text-muted sm:text-base">
                          {step.copy}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
