"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VideoSection } from "@/components/marketing/video-section";
import { motion } from "framer-motion";

export function VideoScrub() {
  return (
    <>
      {/* Section 1: Chaos */}
      <VideoSection src="/clip1.mp4" minHeight="100vh">
        <div className="flex flex-col items-center justify-center min-h-screen text-center px-8 pt-28 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur px-4 py-1.5 text-[11px] tracking-[0.2em] uppercase text-white/80 mb-8">
              <Sparkles className="h-3 w-3" />
              Introducing Cognita
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="text-white font-normal leading-[1.1]"
            style={{ fontSize: "clamp(2.8rem, 7vw, 6rem)" }}
          >
            Everything you&apos;ve
            <br />
            <span className="italic text-white/85">ever written.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.7 }}
            className="mt-6 max-w-xl text-white/70 text-lg md:text-xl leading-relaxed"
          >
            Documents, notes, ideas, code — scattered across a dozen apps.
            Cognita brings it all together.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4 }}
            className="absolute bottom-10 inset-x-0 flex flex-col items-center gap-2"
          >
            <div className="relative h-10 w-6 rounded-full border border-white/30">
              <motion.span
                className="absolute left-1/2 top-1.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-white/80"
                animate={{ y: [0, 16, 0], opacity: [1, 0.2, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-white/50">scroll</span>
          </motion.div>
        </div>
      </VideoSection>

      {/* Section 2: AI appears */}
      <VideoSection src="/clip2.mp4" minHeight="100vh">
        <div className="flex flex-col items-start justify-center min-h-screen px-10 md:px-20 lg:px-32">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/55 mb-4">
            Pipeline I · Universal Ingestion
          </p>
          <h2
            className="text-white font-normal leading-[1.1]"
            style={{ fontSize: "clamp(2.2rem, 5.5vw, 5rem)" }}
          >
            An intelligence
            <br />
            <span className="italic text-white/85">that understands you.</span>
          </h2>
          <p className="mt-6 max-w-lg text-white/70 text-lg leading-relaxed">
            Cognita reads everything — PDFs, DOCX, code, screenshots, voice
            notes — and builds a semantic index in seconds.
          </p>
        </div>
      </VideoSection>

      {/* Section 3: Bird / transformation */}
      <VideoSection src="/clip3.mp4" minHeight="100vh">
        <div className="flex flex-col items-end justify-center min-h-screen px-10 md:px-20 lg:px-32 text-right">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/55 mb-4">
            Pipeline II · Cognitive Mirror
          </p>
          <h2
            className="text-white font-normal leading-[1.1]"
            style={{ fontSize: "clamp(2.2rem, 5.5vw, 5rem)" }}
          >
            Knowledge
            <br />
            <span className="italic text-white/85">takes flight.</span>
          </h2>
          <p className="mt-6 max-w-lg text-white/70 text-lg leading-relaxed">
            Patterns emerge. Connections form between ideas you wrote months
            apart. Forgotten drafts resurface exactly when they matter.
          </p>
        </div>
      </VideoSection>

      {/* Section 4: Knowledge graph + CTA */}
      <VideoSection src="/clip4.mp4" minHeight="100vh">
        <div className="flex flex-col items-center justify-center min-h-screen text-center px-8">
          <h2
            className="text-white font-normal leading-[1.1]"
            style={{ fontSize: "clamp(2.4rem, 6vw, 5.5rem)" }}
          >
            Your second brain.
            <br />
            <span className="italic text-white/85">Always one thought ahead.</span>
          </h2>
          <p className="mt-6 max-w-xl text-white/70 text-lg leading-relaxed">
            A living knowledge graph that grows the more you think with it —
            and quietly composes the idea you were about to have.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="xl" className="group shadow-2xl">
                Enter the system
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="#product">
              <Button
                variant="secondary"
                size="xl"
                className="bg-white/10 text-white border-white/20 hover:bg-white/20 shadow-xl"
              >
                See how it thinks
              </Button>
            </Link>
          </div>
        </div>
      </VideoSection>
    </>
  );
}
