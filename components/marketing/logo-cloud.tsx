"use client";

/**
 * Replaces the fake "Trusted by Stanford / OpenAI" line.
 * Now: a motion-rich "what Cognita reads" band — a marquee of file types and
 * cognitive surfaces it understands. Reads as premium product voice.
 */

import { TextMarquee } from "@/components/motion/text-marquee";
import { motion } from "framer-motion";

const surfaces = [
  "research papers",
  "code repositories",
  "design notes",
  "voice memos",
  "screenshot trails",
  "long-form essays",
  "decision logs",
  "spreadsheets",
  "old drafts",
  "saved threads",
  "lecture transcripts",
  "private journals",
];

export function LogoCloud() {
  return (
    <section className="relative pt-2 pb-20" aria-label="What Cognita understands">
      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="text-center text-[11px] uppercase tracking-[0.32em] text-foreground/55 mb-10"
      >
        Cognita understands
      </motion.p>
      <TextMarquee items={surfaces} speed={55} />
    </section>
  );
}
