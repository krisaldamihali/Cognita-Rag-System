"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Reveal } from "@/components/motion/reveal";
import { TopicClustersSection, type InterestCluster } from "@/components/dashboard/topic-clusters";
import {
  Activity,
  ArrowRight,
  Bookmark,
  Brain,
  CalendarDays,
  FileText,
  Lightbulb,
  Loader,
  MessageSquare,
  Sparkles,
  Telescope,
} from "lucide-react";

type DashboardData = {
  user: { name: string | null; email: string };
  stats: {
    documents: number;
    savedInterests: number;
    memoryNodes: number;
    chunks: number;
    thoughts: number;
  };
  activity: {
    type: "chat" | "document" | "interest" | "profile" | "thought";
    title: string;
    when: string;
    href: string;
  }[];
  interests: { label: string; weight: number }[];
  interestClusters: InterestCluster[];
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return "Late thoughts";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

const activityIcons = {
  chat: MessageSquare,
  document: FileText,
  interest: Bookmark,
  profile: Brain,
  thought: Lightbulb,
};

export default function WorkspaceHome() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).error ?? "Could not load dashboard");
        return res.json();
      })
      .then(setData)
      .catch((err) => {
        console.warn("[workspace] Could not load dashboard:", err);
        setError(err.message ?? "Could not load dashboard");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-10">
      <Reveal>
        <section className="relative overflow-hidden rounded-3xl glass p-6 md:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-aurora-violet/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-aurora-blue/10 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,0.78fr)] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-foreground/[0.04] px-3 py-1.5 text-xs text-foreground/65">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-glow shadow-[0_0_8px_2px_rgba(74,222,128,0.5)]" />
                  Workspace live
                </span>
              </div>
              <h1 className="mt-5 h-display-tight text-4xl md:text-5xl font-normal text-balance">
                {greeting()}{data?.user.name ? `, ${data.user.name}` : ""}.{" "}
                <span className="text-gradient italic">Your workspace is live.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-foreground/60">
                A quick pulse of your library, saved interests, and learned concepts.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <StatCard icon={FileText} k={formatNumber(data?.stats.documents ?? 0)} v="Documents" />
              <StatCard icon={Bookmark} k={formatNumber(data?.stats.savedInterests ?? 0)} v="Saved" />
              <StatCard icon={Brain} k={formatNumber(data?.stats.memoryNodes ?? 0)} v="Concepts" />
            </div>
          </div>
        </section>
      </Reveal>

      {loading && (
        <div className="inline-flex items-center gap-2 text-sm text-foreground/60">
          <Loader className="h-4 w-4 animate-spin" /> Loading your profile...
        </div>
      )}

      {data && (
        <>
          {/* 1. Profile interests */}
          <Reveal>
            <section className="rounded-3xl glass p-7 md:p-8 relative overflow-hidden">
              <div className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-aurora-pink/20 blur-3xl" />
              <div className="relative flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <Telescope className="h-4 w-4 text-foreground/65" />
                    <h2 className="font-semibold tracking-tight text-xl">Profile interests</h2>
                  </div>
                  <p className="mt-1 text-sm text-foreground/55">
                    Dominant patterns from your cognitive profile and saved interests
                  </p>
                </div>
                <Link
                  href="/workspace/mirror"
                  className="inline-flex items-center gap-1 text-xs text-foreground/60 hover:text-foreground transition"
                >
                  Open mirror <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {data.interests.length ? (
                <div className="relative max-w-2xl space-y-4">
                  {[...data.interests]
                    .sort((a, b) => b.weight - a.weight)
                    .map((it, i) => (
                      <div key={it.label}>
                        <div className="text-sm text-foreground/90 font-medium">{it.label}</div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-foreground/[0.05] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${Math.min(100, Math.max(0, it.weight))}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 1.2, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full bg-gradient-aurora bg-[length:220%_100%] animate-aurora-shift shadow-[0_0_12px_-2px_hsl(var(--aurora-violet)/0.6)]"
                          />
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="relative text-sm text-foreground/55">
                  No profile interests yet. Save insights from chat or upload documents, then rebuild your mirror.
                </p>
              )}
            </section>
          </Reveal>

          {/* 2. Topic clusters */}
          <TopicClustersSection clusters={data.interestClusters} />

          {/* 3. Recent activity */}
          <Reveal>
            <section className="rounded-3xl glass p-7 md:p-8 relative overflow-hidden">
              <div className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-aurora-violet/20 blur-3xl" />
              <div className="relative flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-foreground/65" />
                  <h2 className="font-semibold tracking-tight text-xl">Recent activity</h2>
                </div>
                <Link href="/workspace/chat" className="text-xs text-foreground/60 hover:text-foreground transition">
                  View chat <ArrowRight className="inline h-3 w-3" />
                </Link>
              </div>

              {data.activity.length ? (
                <div className="relative flex flex-col gap-2 max-h-[380px] overflow-y-auto scrollbar-thin pr-1">
                  {data.activity.map((a, i) => {
                    const Icon = activityIcons[a.type] ?? Sparkles;
                    return (
                      <Link
                        key={`${a.title}-${i}`}
                        href={a.href}
                        className="flex items-center gap-3 rounded-2xl bg-foreground/[0.04] ring-1 ring-foreground/[0.08] px-4 py-3 transition hover:bg-foreground/[0.06]"
                      >
                        <span className="grid h-8 w-8 place-items-center rounded-xl bg-foreground/[0.05] ring-1 ring-foreground/[0.08] shrink-0">
                          <Icon className="h-3.5 w-3.5 text-foreground/70" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-foreground/90 line-clamp-1 leading-snug">{a.title}</p>
                          <span className="text-[10px] uppercase tracking-wider text-foreground/45">{a.when}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p className="relative text-sm text-foreground/55">
                  No activity yet. Upload documents, ask questions in chat, or save interests to populate this feed.
                </p>
              )}
            </section>
          </Reveal>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, k, v }: { icon: typeof FileText; k: string; v: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-foreground/[0.035] p-3 text-center">
      <Icon className="mx-auto h-4 w-4 text-foreground/50" />
      <div className="mt-2 font-mono text-lg text-foreground/90">{k}</div>
      <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-foreground/45">{v}</div>
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}
