"use client";

import { useEffect, useRef, useState } from "react";

export function ScrollReveal({ children, className = "", delayMs = 0, distance = 22 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -48px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0)" : `translate3d(0, ${distance}px, 0)`,
        transition: `opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 680ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        willChange: visible ? "auto" : "transform, opacity",
      }}
      className={className}
    >
      {children}
    </div>
  );
}

export function ScrollParallax({ children, className = "", speed = 28 }) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.min(1, Math.max(-1, (rect.top + rect.height / 2 - vh / 2) / vh));
      node.style.transform = `translate3d(0, ${(progress * speed).toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [speed]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function ScrollStatement({ phrases }) {
  const containerRef = useRef(null);
  const [activeCount, setActiveCount] = useState(1);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActiveCount(phrases.length);
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const ratio = Math.min(1, Math.max(0, (vh * 0.78 - rect.top) / (vh * 0.52)));
      setActiveCount(Math.max(1, Math.ceil(ratio * phrases.length)));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [phrases.length]);

  return (
    <p
      ref={containerRef}
      className="font-display max-w-[26ch] text-[clamp(1.75rem,1.1rem+2.8vw,3.35rem)] font-semibold leading-[1.12] tracking-[-0.03em]"
    >
      {phrases.map((phrase, idx) => (
        <span
          key={phrase}
          style={{
            opacity: idx < activeCount ? 1 : 0.2,
            transition: "opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="text-ink"
        >
          {phrase}{" "}
        </span>
      ))}
    </p>
  );
}
