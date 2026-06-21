"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Reveal } from "@/components/motion/reveal";

const items = [
  {
    q: "What can I upload?",
    a: "Everything you think with: PDFs, DOCX, slide decks, CSVs, code, research papers, screenshots, images, notes, datasets, and many more formats. Cognita normalizes them into a shared semantic layer.",
  },
  {
    q: "Is my knowledge private?",
    a: "Yes. Your documents, conversations, saved interests, and cognitive profile are scoped to your account. Organization accounts share within a workspace only, never across.",
  },
  {
    q: "How is this different from a chatbot?",
    a: "A chatbot answers questions. Cognita remembers, connects, and evolves with your thinking. It's the difference between a search bar and a co-author who has read everything you've ever written.",
  },
  {
    q: "What is the Cognitive Mirror?",
    a: "A second pipeline that learns your writing style, reasoning patterns, decision-making, and dominant interests, then uses that model to predict, generate, and recover ideas in your voice.",
  },
  {
    q: "Can my team use it?",
    a: "Yes. Sign up as an Organization to invite teammates into a shared knowledge layer with role-based access. Each member still keeps a personal Cognitive Mirror.",
  },
  {
    q: "What about the underlying AI?",
    a: "Cognita is model-agnostic: we use frontier LLMs (Claude, GPT) for reasoning, large embedding models for retrieval, and a vector database for memory. You can plug your own keys.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative py-32">
      <div className="mx-auto max-w-3xl px-8">
        <Reveal>
          <span className="chip">FAQ</span>
          <h2 className="mt-5 h-display text-5xl md:text-6xl font-normal text-center">
            Asked, and <span className="text-gradient italic">answered.</span>
          </h2>
        </Reveal>

        <div className="mt-14 space-y-3">
          {items.map((it, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={it.q} delay={i * 0.04}>
                <motion.div
                  layout
                  className={`rounded-3xl overflow-hidden transition-all duration-500
                    ${isOpen ? "glass-aurora shadow-deep" : "glass"}`}
                >
                  <motion.button
                    layout
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-7 py-5 text-left"
                  >
                    <span className="text-base font-medium tracking-tight pr-4">{it.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="shrink-0 grid h-9 w-9 place-items-center rounded-full border border-border/60"
                    >
                      <Plus className="h-4 w-4 text-foreground/65" />
                    </motion.span>
                  </motion.button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="px-7 pb-6 text-foreground/72 leading-relaxed text-[15px]">
                          {it.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
