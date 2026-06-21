"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const principles = [
  { k: "I.",    h: "Memory should be a feeling, not a folder.",      b: "Cognita keeps the texture of your thinking, not just the artifacts." },
  { k: "II.",   h: "An interface should listen before it speaks.",   b: "Every panel watches what you're doing and quietly adjusts." },
  { k: "III.",  h: "Forgetting is a feature, until it isn't.",       b: "Cognita resurfaces the right idea at the right moment, then steps back." },
  { k: "IV.",   h: "Tools should grow with the people who use them.", b: "Your second pipeline, the Mirror, becomes more you every week." },
  { k: "V.",    h: "Beauty is part of cognition.",                    b: "We obsess over light, depth, and motion because thinking is a feeling too." },
];

export function Manifesto() {
  const ref = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["5%", "-88%"]);

  return (
    <section
      ref={ref}
      className="relative py-24 md:py-32 overflow-hidden"
      aria-label="Cognita Principles"
    >
      <div className="mx-auto max-w-[1180px] px-8 mb-12">
        <div className="flex items-end justify-between gap-6">
          <div>
            <span className="chip">Principles</span>
            <h2 className="mt-4 h-display text-4xl md:text-5xl">
              How we <span className="text-gradient italic">think</span> about thinking.
            </h2>
          </div>
          <div className="hidden md:flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-foreground/55">
            <span className="h-px w-10 bg-foreground/30" />
            scroll or drag
          </div>
        </div>
      </div>

      <motion.div
        ref={trackRef}
        style={{ x }}
        drag="x"
        dragConstraints={{ left: -4000, right: 0 }}
        dragElastic={0.05}
        whileDrag={{ cursor: "grabbing" }}
        className="flex gap-6 px-8 will-change-transform cursor-grab select-none"
      >
        {principles.map((p) => (
          <div
            key={p.k}
            className="shrink-0 w-[78vw] md:w-[44vw] lg:w-[36vw] rounded-3xl glass p-8 md:p-10 relative overflow-hidden pointer-events-none"
          >
            <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-gradient-aurora opacity-30 blur-3xl" />
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-foreground/55">
              Principle {p.k}
            </div>
            <h3 className="mt-5 h-display text-3xl md:text-4xl leading-tight text-balance">
              {p.h}
            </h3>
            <p className="mt-5 text-foreground/65 leading-relaxed text-[15px] text-pretty">{p.b}</p>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
