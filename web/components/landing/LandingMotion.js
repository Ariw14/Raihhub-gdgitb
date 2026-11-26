"use client";

import { LazyMotion, MotionConfig, domMax, m } from "motion/react";

export const EASE_OUT = [0.23, 1, 0.32, 1];
export const EASE_SHUTTER = [0.19, 1, 0.22, 1];
export const SPRING_SNAPPY = { type: "spring", duration: 0.42, bounce: 0.12 };

export function LandingMotionProvider({ children }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export function MotionReveal({ children, className = "", delay = 0, y = 18 }) {
  return (
    <m.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.56, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </m.div>
  );
}
