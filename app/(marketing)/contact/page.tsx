"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Send, Check, MessageCircle, Building2, Newspaper } from "lucide-react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <section className="relative pt-40 pb-32">
      <div className="mx-auto max-w-[1180px] px-8 grid gap-16 lg:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <span className="chip">Contact</span>
          <h1 className="mt-6 h-display-tight text-5xl md:text-6xl font-normal text-balance">
            Let's <span className="text-gradient italic">talk.</span>
          </h1>
          <p className="mt-6 max-w-xl text-foreground/65 text-lg leading-relaxed text-pretty">
            Press, partnerships, research collaborations, or just curious
            questions — we read every note.
          </p>

          <div className="mt-12 space-y-3">
            {[
              { icon: MessageCircle, k: "General", v: "hello@cognita.app" },
              { icon: Building2,     k: "Enterprise", v: "teams@cognita.app" },
              { icon: Newspaper,     k: "Press", v: "press@cognita.app" },
            ].map(({ icon: Icon, k, v }) => (
              <div key={k} className="flex items-center gap-4 rounded-2xl glass p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-foreground/[0.06]">
                  <Icon className="h-4 w-4 text-foreground/80" />
                </span>
                <div className="flex-1">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-foreground/55">{k}</div>
                  <div className="text-sm">{v}</div>
                </div>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="rounded-3xl glass-strong p-8 md:p-9 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input placeholder="Your name" required />
              <Input placeholder="Your email" type="email" required />
            </div>
            <Input placeholder="Subject" required />
            <Textarea placeholder="What's on your mind?" rows={6} required />
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-foreground/55">We typically respond within 24 hours.</p>
              <Button type="submit" disabled={sent} className="min-w-[150px]">
                {sent ? (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-2"
                  >
                    <Check className="h-4 w-4" /> Sent
                  </motion.span>
                ) : (
                  <span className="flex items-center gap-2">
                    Send <Send className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
