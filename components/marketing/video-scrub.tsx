"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const sections = [
  {
    eyebrow: "Introducing Cognita",
    title: "Everything you've ever written.",
    body: "Documents, notes, ideas, and code scattered across a dozen apps. Cognita brings them into one connected workspace.",
    align: "center",
  },
  {
    eyebrow: "Pipeline I · Universal Ingestion",
    title: "An intelligence that understands you.",
    body: "Cognita reads your material and builds a semantic index for grounded search, answers, and exploration.",
    align: "left",
  },
  {
    eyebrow: "Pipeline II · Cognitive Mirror",
    title: "Knowledge becomes a map.",
    body: "Patterns emerge. Connections form between ideas you wrote months apart. Forgotten drafts resurface when they matter.",
    align: "right",
  },
] as const;

export function VideoScrub() {
  return (
    <>
      {sections.map((section) => (
        <section
          key={section.eyebrow}
          className="relative min-h-screen overflow-hidden bg-background px-8 py-28"
        >
          <div className="pointer-events-none absolute inset-0 grid-faint opacity-30" />
          <div className="pointer-events-none absolute inset-0 aurora-wash opacity-40" />
          <div
            className={`relative z-10 mx-auto flex min-h-[70vh] max-w-[1180px] flex-col justify-center ${
              section.align === "right"
                ? "items-end text-right"
                : section.align === "center"
                  ? "items-center text-center"
                  : "items-start text-left"
            }`}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.8 }}
              className="max-w-3xl"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-foreground/[0.04] px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] text-foreground/65">
                <Sparkles className="h-3 w-3" />
                {section.eyebrow}
              </span>
              <h2 className="mt-8 h-display text-5xl font-normal leading-[1.1] md:text-7xl">
                {section.title}
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70 md:text-xl">
                {section.body}
              </p>
            </motion.div>
          </div>
        </section>
      ))}

      <section className="relative min-h-screen px-8 py-28">
        <div className="pointer-events-none absolute inset-0 bg-gradient-aurora opacity-20" />
        <div className="relative z-10 mx-auto flex min-h-[70vh] max-w-[900px] flex-col items-center justify-center text-center">
          <h2 className="h-display text-5xl font-normal leading-[1.1] md:text-7xl">
            Your second brain.
            <br />
            <span className="text-gradient italic">Always one thought ahead.</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70">
            A living knowledge graph that grows the more you think with it.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="xl" className="group shadow-2xl">
                Enter the system
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="#product">
              <Button variant="secondary" size="xl">
                See how it thinks
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
