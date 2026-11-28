"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export default function LandingVideoShowcase() {
  const [nearView, setNearView] = useState(false);
  const [paused, setPaused] = useState(false);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const inViewRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearView(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    preloadObserver.observe(node);
    return () => preloadObserver.disconnect();
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || !nearView) return;

    const syncPlayback = () => {
      const video = videoRef.current;
      if (!video) return;
      if (reduceMotion || paused || !inViewRef.current || document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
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
  }, [nearView, paused, reduceMotion]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-outer border border-line bg-raised p-1.5 shadow-[0_24px_56px_-22px_rgba(15,23,42,0.16)] sm:p-2.5"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-inner bg-page">
        <video
          ref={videoRef}
          src={nearView ? "/videos/raihhub-demo.webm?v=2" : undefined}
          muted
          loop
          playsInline
          preload={nearView ? "metadata" : "none"}
          poster="/images/landing/raihhub-demo-poster.jpg?v=2"
          onCanPlay={(e) => {
            if (!paused && !reduceMotion && inViewRef.current && !document.hidden) {
              e.currentTarget.play().catch(() => {});
            }
          }}
          aria-label="Cuplikan penggunaan RaihHub"
          className="absolute inset-0 h-full w-full object-cover [transform:translateZ(0)]"
        />

        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          className="absolute bottom-2.5 right-2.5 z-10 inline-flex min-h-9 items-center rounded-full border border-line bg-raised/90 px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-raised sm:bottom-3 sm:right-3"
        >
          {paused ? "Putar video" : "Jeda"}
        </button>
      </div>
    </div>
  );
}
