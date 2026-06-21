"use client";

/**
 * Features — a "bento" cinematic grid.
 * Card sizes are deliberate, each card has its own ambient visual (CSS/SVG only).
 */

import { Reveal, RevealStagger, StaggerItem } from "@/components/motion/reveal";
import {
  Brain, Network, Sparkles, FileSearch, Wand2, Compass, Telescope, ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";

export function Features() {
  return (
    <section id="product" className="relative py-32">
      <div className="mx-auto max-w-[1180px] px-8">
        <Reveal className="max-w-3xl">
          <span className="chip"><Sparkles className="h-3.5 w-3.5" /> What it does</span>
          <h2 className="mt-5 h-display text-5xl md:text-6xl font-normal">
            Eight quiet powers,
            <br />
            <span className="text-gradient italic">one cognitive partner.</span>
          </h2>
          <p className="mt-5 text-foreground/65 text-lg max-w-2xl leading-relaxed">
            Cognita isn't a chatbot bolted onto your files. It's a workspace
            that learns the shape of how you think.
          </p>
        </Reveal>

        <RevealStagger className="mt-16 grid grid-cols-12 gap-5" stagger={0.05}>
          {/* Universal ingestion — wide tall card with semantic streams */}
          <StaggerItem className="col-span-12 md:col-span-7 lg:col-span-8">
            <BentoCard className="h-[420px]">
              <div className="absolute inset-0 -z-0 opacity-60">
                <SemanticStreams />
              </div>
              <CardHeader
                icon={FileSearch}
                title="Universal ingestion"
                body="PDFs, DOCX, CSVs, code, slides, screenshots, datasets. Cognita reads everything and builds a semantic index in seconds."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-5 lg:col-span-4">
            <BentoCard className="h-[420px]">
              <div className="absolute inset-0 -z-0">
                <MemoryRibbon />
              </div>
              <CardHeader
                icon={Brain}
                title="Memory that grows"
                body="Every conversation, every saved insight teaches Cognita how you think and what you tend to forget."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-5 lg:col-span-4">
            <BentoCard className="h-[360px]">
              <div className="absolute inset-0 -z-0">
                <GraphPattern />
              </div>
              <CardHeader
                icon={Network}
                title="Living knowledge graph"
                body="Your ideas, projects, and research become a navigable map of relationships you can actually see."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-7 lg:col-span-5">
            <BentoCard className="h-[360px]">
              <div className="absolute inset-0 -z-0 opacity-90">
                <WritingFlow />
              </div>
              <CardHeader
                icon={Wand2}
                title="Continue my thought"
                body="Write half a sentence. Cognita finishes it, in your voice, drawing from years of your saved interests."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-12 lg:col-span-3">
            <BentoCard className="h-[360px]">
              <div className="absolute inset-0 -z-0">
                <CompassDial />
              </div>
              <CardHeader
                icon={Compass}
                title="Idea recovery"
                body="Cognita quietly surfaces abandoned drafts the moment they become relevant again."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-6 lg:col-span-4">
            <BentoCard className="h-[320px]">
              <div className="absolute inset-0 -z-0">
                <PredictiveBars />
              </div>
              <CardHeader
                icon={Telescope}
                title="Predictive interests"
                body="Three months out, Cognita points at the field you'll be obsessed with and gives you a head start."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-6 lg:col-span-4">
            <BentoCard className="h-[320px]">
              <div className="absolute inset-0 -z-0">
                <ShieldPattern />
              </div>
              <CardHeader
                icon={ShieldCheck}
                title="Risk & idea analysis"
                body="Pit two ideas against each other. Cognita maps conflicts, gaps, and odds of working."
              />
            </BentoCard>
          </StaggerItem>

          <StaggerItem className="col-span-12 md:col-span-12 lg:col-span-4">
            <BentoCard className="h-[320px]">
              <div className="absolute inset-0 -z-0">
                <StyleWaves />
              </div>
              <CardHeader
                icon={Sparkles}
                title="Generated in your style"
                body="Startup pitches, research directions, product concepts, all written the way you'd write them."
              />
            </BentoCard>
          </StaggerItem>
        </RevealStagger>
      </div>
    </section>
  );
}

/* ─── Bento shell ─────────────────────────────────────────────────────── */

function BentoCard({
  children,
  className = "",
}: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`group relative h-full rounded-3xl glass overflow-hidden transition-all duration-700 ease-out-expo hover:-translate-y-1 hover:shadow-deep ${className}`}
    >
      {/* aurora wash on hover */}
      <div className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-[conic-gradient(from_120deg,transparent,hsl(var(--aurora-violet)/0.4),transparent_60%)] mix-blend-overlay" />
      <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-gradient-aurora opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-30" />
      {children}
    </div>
  );
}

function CardHeader({
  icon: Icon,
  title,
  body,
}: {
  icon: any;
  title: string;
  body: string;
}) {
  return (
    <div className="relative z-10 flex h-full flex-col justify-end p-7">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground/[0.06] ring-1 ring-foreground/10 backdrop-blur-md">
        <Icon className="h-5 w-5 text-foreground/85" />
      </span>
      <h3 className="mt-5 text-lg md:text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm text-foreground/65 leading-relaxed max-w-md">{body}</p>
    </div>
  );
}

/* ─── Card visuals (all SVG/CSS) ──────────────────────────────────────── */

function SemanticStreams() {
  return (
    <svg viewBox="0 0 800 420" className="h-full w-full">
      <defs>
        <linearGradient id="s1" x1="0" x2="1">
          <stop offset="0" stopColor="hsl(var(--aurora-violet))" stopOpacity="0" />
          <stop offset="0.5" stopColor="hsl(var(--aurora-violet))" stopOpacity="0.5" />
          <stop offset="1" stopColor="hsl(var(--aurora-blue))" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[...Array(12)].map((_, i) => {
        const y = 40 + i * 30;
        return (
          <motion.path
            key={i}
            d={`M -20 ${y} C 200 ${y - 30}, 600 ${y + 30}, 820 ${y}`}
            fill="none"
            stroke="url(#s1)"
            strokeWidth={1.2}
            initial={{ pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 1.6 + i * 0.06, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
          />
        );
      })}
      {[...Array(18)].map((_, i) => (
        <circle
          key={i}
          cx={50 + ((i * 91) % 720)}
          cy={50 + ((i * 53) % 320)}
          r={2 + (i % 3)}
          fill="hsl(var(--aurora-violet))"
          opacity={0.6}
        />
      ))}
    </svg>
  );
}

function MemoryRibbon() {
  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 400 420" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="r1" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="hsl(var(--aurora-violet))" />
            <stop offset="1" stopColor="hsl(var(--aurora-pink))" />
          </linearGradient>
        </defs>
        <motion.path
          d="M 60 60 Q 200 0 340 60 T 340 200 T 60 200 T 60 340 T 340 340"
          fill="none"
          stroke="url(#r1)"
          strokeWidth={2}
          strokeOpacity={0.85}
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
        />
        {[
          [60, 60], [200, 30], [340, 60], [340, 200], [200, 200], [60, 200],
          [60, 340], [200, 370], [340, 340],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="5" fill="hsl(var(--aurora-violet))" />
        ))}
      </svg>
    </div>
  );
}

function GraphPattern() {
  // hex-grid of nodes pulsing slowly
  return (
    <svg viewBox="0 0 500 360" className="h-full w-full">
      {[...Array(7)].map((_, row) =>
        [...Array(10)].map((__, col) => {
          const x = 40 + col * 50 + (row % 2 ? 25 : 0);
          const y = 50 + row * 45;
          return (
            <circle
              key={`${row}-${col}`}
              cx={x}
              cy={y}
              r={2.5}
              fill="hsl(var(--aurora-blue))"
              opacity={0.5 + ((row + col) % 3) * 0.15}
            />
          );
        }),
      )}
      {/* connecting lines */}
      {[...Array(7)].map((_, row) =>
        [...Array(9)].map((__, col) => {
          const x1 = 40 + col * 50 + (row % 2 ? 25 : 0);
          const x2 = 40 + (col + 1) * 50 + (row % 2 ? 25 : 0);
          const y = 50 + row * 45;
          return (
            <line key={`l-${row}-${col}`} x1={x1} y1={y} x2={x2} y2={y} stroke="hsl(var(--aurora-blue))" strokeOpacity="0.18" />
          );
        }),
      )}
    </svg>
  );
}

function WritingFlow() {
  return (
    <div className="relative h-full w-full p-7">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_30%,hsl(var(--aurora-violet)/0.18),transparent_60%)]" />
      <div className="absolute right-7 top-7 hidden max-w-[260px] flex-col gap-2 rounded-2xl border border-border/50 bg-background/20 p-4 backdrop-blur-md sm:flex">
        {["The argument turns on", "whether retrieval is", "an act of reframing"].map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, delay: i * 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="font-mono text-[12px] leading-relaxed text-foreground/48"
          >
            {line}
          </motion.div>
        ))}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="font-mono text-[12px] leading-relaxed text-gradient inline-block max-w-fit"
        >
          rather than search.<span className="ml-0.5 inline-block h-3 w-px bg-foreground/80 animate-pulse" />
        </motion.div>
      </div>
    </div>
  );
}

function CompassDial() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative h-48 w-48">
        <div className="absolute inset-0 rounded-full border border-foreground/15" />
        <div className="absolute inset-3 rounded-full border border-foreground/15" />
        <div className="absolute inset-6 rounded-full border border-foreground/15" />
        <motion.div
          className="absolute inset-0 grid place-items-center"
          animate={{ rotate: 360 }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        >
          <span className="absolute top-1 h-2 w-1 rounded-full bg-aurora-violet shadow-[0_0_10px_2px_hsl(var(--aurora-violet)/0.7)]" />
        </motion.div>
        <span className="absolute inset-0 grid place-items-center text-[10px] font-mono uppercase tracking-[0.2em] text-foreground/45">
          N
        </span>
      </div>
    </div>
  );
}

function PredictiveBars() {
  return (
    <div className="absolute inset-0 flex items-end gap-1 p-7 pt-10">
      {[14, 22, 18, 28, 26, 38, 44, 36, 52, 60, 56, 68, 72, 84, 96].map((h, i) => (
        <motion.div
          key={i}
          initial={{ height: 0, opacity: 0 }}
          whileInView={{ height: `${h}%`, opacity: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 1.2, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 rounded-md bg-gradient-to-t from-aurora-violet/60 via-aurora-blue/50 to-aurora-pink/40"
        />
      ))}
    </div>
  );
}

function ShieldPattern() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <svg viewBox="0 0 200 200" className="h-44 w-44">
        <motion.path
          d="M 100 20 L 170 50 L 170 120 Q 170 170 100 190 Q 30 170 30 120 L 30 50 Z"
          fill="none"
          stroke="hsl(var(--aurora-violet))"
          strokeWidth={1.2}
          strokeOpacity={0.7}
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 2 }}
        />
        <motion.path
          d="M 100 60 L 145 80 L 145 122 Q 145 150 100 160 Q 55 150 55 122 L 55 80 Z"
          fill="none"
          stroke="hsl(var(--aurora-pink))"
          strokeWidth={1}
          strokeOpacity={0.5}
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 2, delay: 0.3 }}
        />
        <circle cx="100" cy="105" r="4" fill="hsl(var(--aurora-violet))" />
      </svg>
    </div>
  );
}

function StyleWaves() {
  return (
    <svg viewBox="0 0 400 320" className="h-full w-full">
      {[...Array(6)].map((_, i) => {
        const y = 80 + i * 30;
        return (
          <motion.path
            key={i}
            d={`M 0 ${y} C 100 ${y - 30 + i * 4}, 300 ${y + 30 - i * 4}, 400 ${y}`}
            fill="none"
            stroke="hsl(var(--aurora-pink))"
            strokeWidth={1.4}
            strokeOpacity={0.25 + i * 0.08}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 2, delay: i * 0.1 }}
          />
        );
      })}
    </svg>
  );
}
