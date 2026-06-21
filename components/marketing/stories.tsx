"use client";
import { VideoBg } from "@/components/marketing/video-bg";
import { Reveal } from "@/components/motion/reveal";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

export function Stories() {
  return (
    <section id="stories" className="relative py-32 overflow-hidden">
      <VideoBg src="/clip6.mp4" opacity={0.18} style={{ zIndex: -1 }} />

      {/* ambient orbs */}
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[hsl(var(--aurora-violet)/0.12)] blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/3 h-80 w-80 rounded-full bg-[hsl(var(--aurora-pink)/0.08)] blur-[80px]" />

      <div className="mx-auto max-w-[1180px] px-8">

        {/* two-column layout */}
        <div className="grid md:grid-cols-2 gap-16 items-center">

          {/* Left: heading + story text */}
          <Reveal>
            <span className="chip">
              <Sparkles className="h-3.5 w-3.5" /> Our story
            </span>
            <h2 className="mt-5 h-display text-5xl md:text-6xl font-normal leading-[1.04]">
              We're building a{" "}
              <span className="text-gradient italic">kinder</span>{" "}
              kind of intelligence.
            </h2>

            <div className="mt-10 space-y-5 text-foreground/70 text-[16px] leading-[1.85]">
              <p>
                Cognita started with a small frustration: tools that forget.
                We open a new tab, write a sharp thought, and three weeks
                later that thought is gone, buried in a doc, a chat, a screenshot.
              </p>
              <p>
                We wanted something that{" "}
                <em className="text-foreground/90 not-italic font-medium">remembers like a mind</em>.
                Not just storage. Connection. Continuity. The quiet pleasure
                of seeing how your interests evolved over a year.
              </p>
              <p>
                We believe this kind of AI shouldn't feel cold. It should feel
                like candlelight in a library.{" "}
                <span className="text-gradient">Cognita is our attempt at that.</span>
              </p>
            </div>

          </Reveal>

          {/* Right: pull quote card */}
          <Reveal delay={0.2}>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              className="relative rounded-3xl glass-aurora p-10 overflow-hidden"
            >
              {/* decorative quote mark */}
              <span className="absolute -top-4 -left-2 font-display text-[9rem] leading-none text-foreground/[0.04] select-none pointer-events-none">
                "
              </span>

              {/* aurora glow */}
              <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-gradient-aurora opacity-20 blur-3xl" />

              <blockquote className="relative z-10 italic font-display text-2xl md:text-[1.65rem] leading-[1.55] text-foreground/85 text-balance">
                "We don't want to replace your thinking. We want to give your
                thinking a place to live, to be reflected back to you,
                and to grow."
              </blockquote>

              <div className="mt-8 flex items-center gap-3">
                <span className="h-px flex-1 bg-foreground/15" />
                <span className="text-sm text-foreground/50 tracking-wide">
                  The Cognita team
                </span>
              </div>
            </motion.div>
          </Reveal>

        </div>
      </div>
    </section>
  );
}
