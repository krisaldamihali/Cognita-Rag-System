"use client";
import { VideoBg } from "@/components/marketing/video-bg";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Magnetic } from "@/components/motion/magnetic";

export function CTA() {
  return (
    <section className="relative py-32">
      <VideoBg src="/clip5.mp4" opacity={0.25} style={{ zIndex: -1 }} />
      <div className="mx-auto max-w-5xl px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[40px] glass-strong p-12 md:p-20 text-center">
            <motion.div
              className="absolute inset-0 -z-10 opacity-40"
              style={{
                background:
                  "conic-gradient(from 0deg at 50% 50%, hsl(var(--aurora-violet)/0.5), hsl(var(--aurora-blue)/0.5), hsl(var(--aurora-pink)/0.5), hsl(var(--aurora-peach)/0.5), hsl(var(--aurora-violet)/0.5))",
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
              className="absolute inset-0 -z-10 bg-gradient-aurora opacity-30"
              animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
              transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
              style={{ backgroundSize: "220% 220%" }}
            />
            <div className="absolute inset-0 -z-10 opacity-50 grid-faint" />
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_40%,hsl(var(--background))_85%)]" />

            <h2 className="h-display text-5xl md:text-7xl font-normal text-balance">
              Your mind, <span className="text-gradient italic" style={{ paddingRight: "0.15em" }}>externalized</span>.
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-foreground/72 text-lg leading-relaxed text-pretty">
              Start your cognitive journey free. The longer you stay, the more
              Cognita understands the way you actually think.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Magnetic strength={0.3}>
                <Link href="/signup">
                  <Button size="xl" className="group">
                    Create your account
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </Magnetic>
              <Link href="/contact">
                <Button variant="secondary" size="xl">Talk to a human</Button>
              </Link>
            </div>

          </div>
        </Reveal>
      </div>
    </section>
  );
}
