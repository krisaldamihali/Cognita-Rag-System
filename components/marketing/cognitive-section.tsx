"use client";
import { VideoBg } from "@/components/marketing/video-bg";

import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Reveal } from "@/components/motion/reveal";
import { Bookmark, Sparkles } from "lucide-react";

const SemanticGraph = dynamic(
  () => import("@/components/three/semantic-graph-static").then((m) => m.SemanticGraph),
  { ssr: false, loading: () => <div className="aspect-square" /> },
);

const steps = [
  {
    n: "01",
    title: "You save what matters",
    body: "Hit Save in My Interests on any idea, document, message, or insight. Cognita stores it in your private knowledge layer.",
  },
  {
    n: "02",
    title: "It learns how you think",
    body: "A second pipeline studies your style, reasoning, creativity, and decision-making, quietly, in the background.",
  },
  {
    n: "03",
    title: "Your mind becomes a map",
    body: "Patterns become nodes. Nodes connect into a living graph. You can finally see how your interests evolve.",
  },
  {
    n: "04",
    title: "Cognita writes with you",
    body: "It continues your thoughts, surfaces forgotten work, and proposes ideas only you would have had, three steps earlier.",
  },
];

export function CognitiveSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const orbY = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const orbScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.92, 1.04, 1]);
  const orbRotate = useTransform(scrollYProgress, [0, 1], [0, 12]);

  return (
    <section id="mirror" className="relative py-32" ref={ref}>
      <VideoBg src="/clip4.mp4" opacity={0.25} style={{ zIndex: -1 }} />
      <div className="mx-auto max-w-[1180px] px-8">
        <Reveal className="max-w-3xl">
          <h2 className="mt-6 h-display text-5xl md:text-6xl font-normal">
            An AI that builds a
            <br />
            <span className="text-gradient italic">digital version of your mind.</span>
          </h2>
          <p className="mt-5 text-foreground/65 text-lg max-w-2xl leading-relaxed">
            Not a chatbot. A mirror. Cognita studies the shape of your thinking
            and lets you stand outside it for the first time.
          </p>
        </Reveal>

        <div className="mt-20 grid items-start gap-16 lg:grid-cols-2">
          <div className="lg:sticky lg:top-32">
            <motion.div
              style={{ y: orbY, scale: orbScale, rotate: orbRotate }}
              className="relative aspect-square rounded-[2.5rem] glass-strong overflow-hidden"
            >
              <span className="ring-aurora rounded-[2.5rem] absolute inset-0 pointer-events-none" />
              <div className="pointer-events-none absolute -inset-12 mesh-aurora opacity-40 blur-3xl" />
              <SemanticGraph className="absolute inset-0" />

              <div className="absolute top-4 left-4 flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-foreground/55">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(74,222,128,0.6)] animate-pulse-glow" />
                live · knowledge graph
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <span className="chip text-[11px]">
                  <Sparkles className="h-3 w-3" /> Active layers · 4
                </span>
                <span className="text-foreground/55 text-[11px] font-mono">
                  16 nodes · growing
                </span>
              </div>

              {["top-3 left-3", "top-3 right-3", "bottom-3 left-3", "bottom-3 right-3"].map((p) => (
                <span key={p} className={`absolute ${p} h-3 w-3 rounded-sm border border-foreground/30`} />
              ))}
            </motion.div>
          </div>

          <div className="space-y-6">
            {steps.map((s, i) => (
              <StoryStep key={s.n} step={s} index={i} progress={scrollYProgress} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StoryStep({
  step,
  index,
  progress,
}: {
  step: { n: string; title: string; body: string };
  index: number;
  progress: any;
}) {
  const span = 0.18;
  const start = 0.12 + index * 0.16;
  const opacity = useTransform(progress, [start - 0.08, start, start + span, start + span + 0.18], [0.4, 1, 1, 0.5]);
  const x = useTransform(progress, [start - 0.1, start], [40, 0]);
  return (
    <motion.div style={{ opacity, x }}>
      <div className="rounded-3xl glass p-7 md:p-8">
        <div className="flex items-baseline gap-5">
          <span className="font-display text-4xl text-gradient leading-none">{step.n}</span>
          <h3 className="text-xl md:text-2xl font-semibold tracking-tight">{step.title}</h3>
        </div>
        <p className="mt-4 text-foreground/70 leading-relaxed">{step.body}</p>
      </div>
    </motion.div>
  );
}
