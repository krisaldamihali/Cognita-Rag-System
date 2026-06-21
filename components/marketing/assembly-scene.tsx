"use client";

import { motion } from "framer-motion";
import { VideoBg } from "@/components/marketing/video-bg";

const stages = [
  {
    title: "01 · Ingestion",
    headline: "Scattered thoughts",
    suffix: "converge.",
    body: "Cognita reads everything you've ever written, papers, notes, screenshots, code, and arranges it into a working memory.",
    align: "left",
    grad: "from-violet-500/20 via-purple-500/10 to-transparent",
  },
  {
    title: "02 · Connection",
    headline: "A neural map of your",
    suffix: "mind.",
    body: "Patterns become nodes. Nodes connect into a living knowledge graph that grows the more you think with it.",
    align: "right",
    grad: "from-sky-500/20 via-blue-500/10 to-transparent",
  },
  {
    title: "03 · Cognition",
    headline: "A memory that thinks",
    suffix: "with you.",
    body: "Your map becomes a cognitive partner, one that remembers your forgotten ideas and finishes your half-written thoughts.",
    align: "left",
    grad: "from-pink-500/20 via-fuchsia-500/10 to-transparent",
  },
] as const;

export function AssemblyScene() {
  return (
    <section id="assembly" className="relative py-32 overflow-hidden">
      <VideoBg src="/clip2.mp4" opacity={0.35} />
      <div className="absolute inset-0 aurora-wash opacity-60 pointer-events-none" />
      <div className="absolute inset-0 grid-faint opacity-30 pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-[1180px] px-8 flex flex-col gap-10">
        {stages.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            className={`flex ${s.align === "right" ? "justify-end" : "justify-start"}`}
          >
            <div className="relative max-w-md rounded-3xl glass-aurora p-7 md:p-8 overflow-hidden">
              <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${s.grad} rounded-3xl`} />
              <div className="relative z-10">
                <p className="text-[11px] uppercase tracking-[0.22em] text-foreground/55">{s.title}</p>
                <h3 className="mt-3 h-display text-3xl md:text-4xl">
                  {s.headline} <span className="text-gradient italic">{s.suffix}</span>
                </h3>
                <p className="mt-3 text-foreground/70 leading-relaxed text-[15px]">{s.body}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
