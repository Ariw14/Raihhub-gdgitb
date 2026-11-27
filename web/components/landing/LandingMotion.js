"use client";

import { LazyMotion, MotionConfig, domMax, m, stagger } from "motion/react";

export const EASE_OUT = [0.16, 1, 0.3, 1];
export const EASE_SHUTTER = [0.19, 1, 0.22, 1];
export const SPRING_SNAPPY = { type: "spring", duration: 0.62, bounce: 0.08 };

const VIEWPORT_CONFIG = { once: true, amount: 0.18, margin: "0px 0px -56px 0px" };

const DIRECTION_INITIAL = {
  up: { opacity: 0, y: 28, scale: 0.985 },
  left: { opacity: 0, x: -32, y: 10, scale: 0.985 },
  right: { opacity: 0, x: 32, y: 10, scale: 0.985 },
  shutter: { opacity: 0, y: 24, scale: 0.985 },
};

const DIRECTION_ANIMATE = {
  up: { opacity: 1, y: 0, scale: 1 },
  left: { opacity: 1, x: 0, y: 0, scale: 1 },
  right: { opacity: 1, x: 0, y: 0, scale: 1 },
  shutter: { opacity: 1, y: 0, scale: 1 },
};

export function LandingMotionProvider({ children }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export function MotionReveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}) {
  const initial = DIRECTION_INITIAL[direction] ?? DIRECTION_INITIAL.up;
  const animate = DIRECTION_ANIMATE[direction] ?? DIRECTION_ANIMATE.up;
  const duration = direction === "shutter" ? 1.08 : 0.92;
  const ease = direction === "shutter" ? EASE_SHUTTER : EASE_OUT;

  return (
    <m.div
      initial={initial}
      whileInView={animate}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration, delay, ease }}
      className={className}
    >
      {children}
    </m.div>
  );
}

const STAGGER_CONTAINER = {
  hidden: {},
  show: {
    transition: {
      delayChildren: stagger(0.14, { ease: "easeOut" }),
    },
  },
};

export function MotionStagger({ children, className = "" }) {
  return (
    <m.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT_CONFIG}
      className={className}
    >
      {children}
    </m.div>
  );
}

export function MotionStaggerItem({
  children,
  className = "",
  direction = "up",
}) {
  const hidden = DIRECTION_INITIAL[direction] ?? DIRECTION_INITIAL.up;
  const show = {
    ...(DIRECTION_ANIMATE[direction] ?? DIRECTION_ANIMATE.up),
    transition: { duration: 0.86, ease: EASE_OUT },
  };

  return (
    <m.div variants={{ hidden, show }} className={className}>
      {children}
    </m.div>
  );
}
