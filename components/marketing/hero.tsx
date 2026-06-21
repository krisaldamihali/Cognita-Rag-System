"use client";
import { VideoBg } from "@/components/marketing/video-bg";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Magnetic } from "@/components/motion/magnetic";

export function Hero() {
  return (
    <section className="relative pt-36 pb-28 md:pt-44 md:pb-40 overflow-hidden">
      {/* looping video ambient background */}
      <VideoBg src="/clip1.mp4" opacity={0.38} style={{ zIndex: -1 }} />

      {/* faint dot field */}
      <div className="pointer-events-none absolute inset-0 -z-0 opacity-40 dot-field" />

      {/* sweeping aurora curtain */}
      <div className="pointer-events-none absolute inset-x-0 top-1/3 -z-0 h-[60%] bg-[radial-gradient(70%_60%_at_50%_40%,hsl(var(--aurora-violet)/0.18),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(ellipse_58%_46%_at_50%_48%,hsl(var(--background)/0.78)_0%,hsl(var(--background)/0.54)_35%,hsl(var(--background)/0.18)_62%,transparent_78%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-40 bg-gradient-to-b from-background/45 to-transparent" />

      {/* floating semantic tags */}
      <FloatingTags />

      <div className="relative z-10 mx-auto max-w-[1180px] px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center text-center lg:text-left">
          {/* Left meta column */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:flex flex-col gap-3 text-[11px] tracking-[0.18em] uppercase text-foreground/55"
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-px w-8 bg-foreground/40" /> Cognitive
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-px w-8 bg-foreground/40" /> v2 · Living interface
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-px w-8 bg-foreground/40" /> Early access open
            </span>
          </motion.div>

          {/* Center title block */}
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="inline-flex"
            >
              <span className="chip-aurora">
                <Sparkles className="h-3.5 w-3.5" />
                Introducing Cognita — A cinematic intelligence system
              </span>
            </motion.div>

            <h1 className="mt-7 h-display-tight text-[clamp(2.6rem,7.2vw,6.2rem)] font-normal drop-shadow-[0_8px_28px_hsl(var(--background)/0.75)]">
              <MorphLine text="Your second brain." delay={0.15} />
              <br />
              <span className="text-gradient italic">
                <MorphLine text="Always one thought ahead." delay={0.45} />
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.95 }}
              className="mx-auto mt-8 max-w-2xl text-[17px] md:text-[18px] text-foreground/86 leading-relaxed text-balance drop-shadow-[0_4px_18px_hsl(var(--background)/0.9)]"
            >
              Cognita reads everything you've ever written, learns how you think,
              and quietly composes a living model of your mind, so the right
              idea is always one search, one whisper, one breath away.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.15 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-3"
            >
              <Magnetic strength={0.3}>
                <Link href="/signup">
                  <Button size="xl" className="group">
                    Enter the system
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </Magnetic>
              <Link href="#product">
                <Button variant="secondary" size="xl">
                  See how it thinks
                </Button>
              </Link>
            </motion.div>

          </div>

          {/* Right meta column */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:flex flex-col items-end gap-3 text-[11px] tracking-[0.18em] uppercase text-foreground/55"
          >
            <span className="inline-flex items-center gap-2">
              Long-context retrieval <span className="h-px w-8 bg-foreground/40" />
            </span>
            <span className="inline-flex items-center gap-2">
              Cognitive Mirror <span className="h-px w-8 bg-foreground/40" />
            </span>
            <span className="inline-flex items-center gap-2">
              Living knowledge graph <span className="h-px w-8 bg-foreground/40" />
            </span>
          </motion.div>
        </div>
      </div>

      {/* scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="absolute inset-x-0 bottom-8 z-10 mx-auto w-fit"
      >
        <div className="flex flex-col items-center gap-2">
          <div className="relative h-10 w-6 rounded-full border border-foreground/25">
            <motion.span
              className="absolute left-1/2 top-1.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-foreground/70"
              animate={{ y: [0, 16, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-foreground/50">scroll</span>
        </div>
      </motion.div>

      {/* bottom fade */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background/80 z-[5]" />
    </section>
  );
}

function MorphLine({ text, delay = 0 }: { text: string; delay?: number }) {
  const chars = useMemo(() => Array.from(text), [text]);
  return (
    <span className="inline-block">
      {chars.map((c, i) =>
        c === " " ? (
          <span key={i} style={{ display: "inline-block", width: "0.28em" }} />
        ) : (
          <motion.span
            key={i}
            style={{ display: "inline-block" }}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: delay + i * 0.022, ease: [0.22, 1, 0.36, 1] }}
          >
            {c}
          </motion.span>
        )
      )}
    </span>
  );
}

function FloatingTags() {
  const tags = [
    { label: "documents", top: "22%", left: "8%",   delay: 1.0 },
    { label: "your style", top: "16%", right: "10%", delay: 1.2 },
    { label: "memory",     top: "62%", left: "6%",   delay: 1.4 },
    { label: "intuition",  top: "70%", right: "8%",  delay: 1.5 },
    { label: "graph",      top: "40%", left: "14%",  delay: 1.1 },
    { label: "voice",      top: "44%", right: "14%", delay: 1.3 },
  ];
  return (
    <>
      {tags.map((t, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: t.delay, ease: [0.22, 1, 0.36, 1] }}
          className="hidden md:block absolute z-[1] chip text-[10px] tracking-[0.18em] uppercase"
          style={{
            top: t.top,
            left: (t as any).left,
            right: (t as any).right,
            animation: `float-y 7s ease-in-out infinite`,
            animationDelay: `${i * 0.4}s`,
          }}
        >
          <span className="h-1 w-1 rounded-full bg-aurora-violet" />
          {t.label}
        </motion.span>
      ))}
    </>
  );
}
