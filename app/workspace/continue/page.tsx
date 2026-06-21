"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader, Sparkles, Wand2 } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { markdownToHtml } from "@/lib/markdown-html";

export default function ContinuePage() {
  const [text, setText] = useState("");
  const [out, setOut] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setOut(null);
    setError(null);
    const res = await fetch("/api/mirror/continue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: text }),
    });
    setLoading(false);
    if (!res.ok) {
      console.warn("[continue] Could not continue thought:", await res.json().catch(() => null));
      return;
    }
    setOut((await res.json()).answer);
  }

  return (
    <div className="space-y-8">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Continue my thought</p>
        <h1 className="mt-2 h-display text-5xl font-normal">
          Pick up where <span className="text-gradient italic">you left off.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-foreground/65 leading-relaxed">
          Write an unfinished idea. Cognitive Mirror AI continues it using your interests, profile, and personal knowledge patterns.
        </p>
      </Reveal>

      <Reveal className="w-full">
        <div className="relative z-10 w-full rounded-3xl glass p-5 md:p-7 space-y-4 overflow-hidden">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            className="block min-h-44 w-full min-w-0 resize-y rounded-2xl border border-border/70 bg-surface/80 px-5 py-4 text-base leading-relaxed text-foreground caret-accent placeholder:text-foreground/40 outline-none transition-colors focus:border-accent/60"
            placeholder="Paste one of your unfinished thoughts, or start from a saved interest..."
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-foreground/55">Uses your saved interests, uploaded documents, and live Cognitive Mirror profile.</p>
            <Button onClick={run} disabled={loading || !text.trim()}>
              {loading ? <Loader className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {loading ? "Thinking…" : "Continue"}
            </Button>
          </div>
        </div>
      </Reveal>

      <AnimatePresence>
        {out && (
          <motion.div
            initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl glass p-7"
          >
            <div className="flex items-center gap-2 text-xs text-foreground/55 mb-3">
              <Sparkles className="h-3.5 w-3.5" /> MIRROR AI · in your evolving voice
            </div>
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-[15px] leading-relaxed text-foreground/90"
              dangerouslySetInnerHTML={{ __html: markdownToHtml(out) }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
