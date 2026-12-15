import type { Transition, Variants } from "motion/react";

/**
 * Calibrated spring and easing presets for Vesper's warm-obsidian editorial motion.
 * Strictly animates compositor properties (transform, opacity) for 60 FPS on mobile.
 */
export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

/** Snappy tactile spring for press feedback, popovers, and shared layoutId indicators. */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 32,
  mass: 0.8,
};

/** Editorial settle spring for cards, dialogs, hero blocks, and live chat messages. */
export const SPRING_SETTLE: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 28,
  mass: 0.9,
};

/** Fast enter-only route glide (no exit-blocking mode="wait"). */
export const ROUTE_ENTER_TRANSITION: Transition = {
  duration: 0.2,
  ease: EASE_EDITORIAL,
};

/** Fast exit for overlays, popovers, and dialogs. */
export const EXIT_QUICK: Transition = {
  duration: 0.14,
  ease: EASE_EDITORIAL,
};

/** Scroll reveal viewport config — fires once without delaying primary content. */
export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
} as const;

export const heroStaggerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
};

export const heroItemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRING_SETTLE,
  },
};
