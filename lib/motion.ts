// Shared motion tokens for Framer Motion — keeps the choreography consistent.
import type { Variants, Transition } from "framer-motion";

export const ease = {
  outExpo: [0.16, 1, 0.3, 1] as const,
  outQuint: [0.22, 1, 0.36, 1] as const,
  inOutQuart: [0.76, 0, 0.24, 1] as const,
  spring: [0.34, 1.56, 0.64, 1] as const,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: ease.outQuint },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show:   { opacity: 1, transition: { duration: 0.7, ease: ease.outQuint } },
};

export const stagger = (delay = 0.07): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: delay } },
});

export const float: Transition = {
  duration: 6,
  repeat: Infinity,
  repeatType: "mirror",
  ease: "easeInOut",
};

export const slideUpSpring: Transition = {
  type: "spring",
  stiffness: 220,
  damping: 28,
  mass: 0.6,
};
