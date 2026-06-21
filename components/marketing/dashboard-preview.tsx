"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Reveal } from "@/components/motion/reveal";
import {
  Search, Sparkles, FileText, Brain, Network, Bookmark, Send, Lightbulb, Telescope,
} from "lucide-react";

/**
 * "The Workspace" — a 3D-tilted, parallax preview of the live workspace.
 * Now richer: sidebar, threaded chat with Cognita drafting, right rail with
 * emerging interests, ambient overlay, depth shadows, scroll choreography.
 */
export function DashboardPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [24, 0, -12]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.88, 1, 0.95]);
  const y = useTransform(scrollYProgress, [0, 1], [40, -60]);

  return (
    <section id="workspace" className="relative py-32" ref={ref}>
      <div className="mx-auto max-w-[1180px] px-8 text-center">
        <Reveal>
          <span className="chip">
            <Sparkles className="h-3.5 w-3.5" /> The workspace
          </span>
          <h2 className="mt-5 h-display text-5xl md:text-6xl font-normal">
            A workspace that
            <br />
            <span className="text-gradient italic">breathes with you.</span>
          </h2>
          <p className="mt-5 mx-auto max-w-2xl text-foreground/65 text-lg leading-relaxed">
            Not a dashboard. A studio. Every panel is alive, every node is
            yours, every interaction teaches Cognita more about the way you think.
          </p>
        </Reveal>

        <div className="mt-20 perspective-2000">
          <motion.div
            style={{ rotateX, scale, y }}
            className="mx-auto max-w-[1080px] preserve-3d"
          >
            <DashboardMock />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function DashboardMock() {
  return (
    <div className="relative rounded-[28px] glass-strong p-3 shadow-deep ring-1 ring-foreground/10">
      {/* aurora glow under the window */}
      <div className="absolute -inset-x-8 -bottom-12 h-40 bg-gradient-aurora opacity-25 blur-3xl rounded-full -z-10" />
      <div className="absolute inset-0 rounded-[28px] bg-gradient-aurora opacity-[0.08] blur-2xl -z-10 animate-aurora-shift bg-[length:220%_220%]" />

      <div className="rounded-[22px] border border-border/60 bg-surface/85 backdrop-blur-xl overflow-hidden">
        {/* window chrome */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/60">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/60" />
          </div>
          <div className="text-[11px] text-foreground/55 font-mono">cognita.app/workspace</div>
          <div className="text-[10px] text-foreground/40">⌘ K</div>
        </div>

        <div className="grid grid-cols-12 min-h-[480px] divide-x divide-border/50">
          {/* sidebar */}
          <aside className="col-span-3 p-4 space-y-1 text-left">
            <div className="px-2 mb-2 text-[10px] uppercase tracking-[0.2em] text-foreground/45">
              Workspace
            </div>
            <SideItem icon={Sparkles} label="Today" active />
            <SideItem icon={FileText} label="Documents" badge="247" />
            <SideItem icon={Network} label="Knowledge graph" />

            <div className="px-2 mt-5 mb-2 text-[10px] uppercase tracking-[0.2em] text-foreground/45">
              Mirror
            </div>
            <SideItem icon={Brain} label="Profile" />
            <SideItem icon={Bookmark} label="My interests" badge="38" />
            <SideItem icon={Lightbulb} label="Continue my thought" />
            <SideItem icon={Telescope} label="Predictive" />
          </aside>

          {/* main */}
          <section className="col-span-6 p-5 text-left space-y-3">
            <div className="rounded-2xl glass p-4">
              <div className="flex items-center gap-2 text-[11px] text-foreground/60 mb-2">
                <Sparkles className="h-3 w-3" /> Cognita
              </div>
              <p className="text-[13px] text-foreground/85 leading-relaxed">
                You've returned to RAG architectures this week. Your{" "}
                <em>Helios</em> draft from March proposes a similar contextual
                rerank — should I pull it forward?
              </p>
            </div>
            <div className="rounded-2xl bg-foreground/[0.06] p-4 ml-12">
              <div className="flex items-center gap-2 text-[11px] text-foreground/60 mb-1.5">You</div>
              <p className="text-[13px] text-foreground/85">
                Yes — and show me the conflicting decision graph.
              </p>
            </div>
            <div className="rounded-2xl glass p-4">
              <div className="flex items-center gap-2 text-[11px] text-foreground/60 mb-2">
                <Sparkles className="h-3 w-3" /> Cognita · drafting in your voice
              </div>
              <div className="space-y-1.5">
                <div className="h-2 w-[88%] rounded-full bg-gradient-aurora opacity-70 animate-shimmer-x bg-[length:200%_100%]" />
                <div className="h-2 w-[72%] rounded-full bg-foreground/10" />
                <div className="h-2 w-[80%] rounded-full bg-foreground/10" />
                <div className="h-2 w-[64%] rounded-full bg-foreground/10" />
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-2xl glass p-2.5">
              <Search className="h-3.5 w-3.5 ml-2 text-foreground/45" />
              <input
                disabled
                placeholder="Ask anything, or continue a thought…"
                className="flex-1 bg-transparent text-[13px] placeholder:text-foreground/40 outline-none"
              />
              <button className="grid h-8 w-8 place-items-center rounded-full bg-gradient-aurora text-white shadow-[0_8px_24px_-8px_hsl(var(--aurora-violet)/0.6)]">
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          {/* right rail */}
          <aside className="col-span-3 p-4 text-left space-y-3">
            <div className="text-[10px] uppercase tracking-[0.2em] text-foreground/50">
              Active context
            </div>
            <ContextCard title="Helios — RAG draft" detail="March 2024 · 24 chunks" />
            <ContextCard title="Insurance retrieval notes" detail="May · vector store" />
            <ContextCard title="Embedding rerank survey" detail="Saved · 8 highlights" />

            <div className="mt-5 text-[10px] uppercase tracking-[0.2em] text-foreground/50">
              Emerging interests
            </div>
            <div className="space-y-2">
              {[
                { l: "contextual retrieval", w: 84 },
                { l: "long-context reranking", w: 62 },
                { l: "agentic RAG patterns", w: 71 },
              ].map((it) => (
                <div key={it.l}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-foreground/80">{it.l}</span>
                    <span className="text-foreground/45">{it.w}%</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-foreground/[0.05] overflow-hidden">
                    <div
                      className="h-full bg-gradient-aurora bg-[length:220%_100%] animate-aurora-shift"
                      style={{ width: `${it.w}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function SideItem({
  icon: Icon, label, active, badge,
}: { icon: any; label: string; active?: boolean; badge?: string }) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] cursor-pointer transition
        ${active ? "bg-foreground/[0.08] text-foreground" : "text-foreground/75 hover:bg-foreground/5"}`}
    >
      <span className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5" /> {label}
      </span>
      {badge && <span className="text-[10px] text-foreground/50">{badge}</span>}
    </div>
  );
}

function ContextCard({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-surface/55 p-2.5">
      <div className="text-[12px] font-medium">{title}</div>
      <div className="text-[10px] text-foreground/55 mt-0.5">{detail}</div>
    </div>
  );
}
