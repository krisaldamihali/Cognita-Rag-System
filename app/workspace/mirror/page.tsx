"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Reveal, RevealStagger, StaggerItem } from "@/components/motion/reveal";
import { Brain, Compass, Lightbulb, Loader, MessageSquare, RefreshCw } from "lucide-react";
import Link from "next/link";

type Profile = {
  archetype: string;
  summary: string;
  writingStyle: { tone: string; verbosity: number; metaphorDensity: number };
  reasoningPatterns: string[];
  dominantInterests: { label: string; weight: number }[];
  decisionStyle: string;
  predictions: { title: string; body: string; confidence: number }[];
};

type ForgottenIdea = {
  topic: string;
  last_mentioned: string;
  original_context: string;
  why_relevant_now: string;
};

export default function MirrorPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(true);
  const [, setError] = useState<string | null>(null);
  const [forgottenIdeas, setForgottenIdeas] = useState<ForgottenIdea[]>([]);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [forgottenBusy, setForgottenBusy] = useState(false);
  const [forgottenError, setForgottenError] = useState(false);

  function logSilentError(scope: string, value: unknown) {
    console.warn(`[mirror] ${scope}:`, value);
  }
  const [forgottenLoaded, setForgottenLoaded] = useState(false);

  async function load(rebuild = false) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/mirror/profile${rebuild ? "?rebuild=1" : ""}`);
    setBusy(false);
    if (!res.ok) {
      logSilentError("Could not build profile", await res.json().catch(() => null));
      return;
    }
    setProfile((await res.json()).profile);
  }

  useEffect(() => {
    load();
  }, []);

  async function loadForgottenIdeas() {
    setForgottenBusy(true);
    setForgottenError(false);
    try {
      const res = await fetch("/api/cognitive/forgotten-ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentContext: profile?.summary ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        logSilentError("Could not load forgotten ideas", data.error ?? data);
        setForgottenError(true);
        return;
      }
      setForgottenIdeas(data.forgotten_ideas ?? []);
      setRecoveryMessage(data.recovery_message ?? null);
      setForgottenLoaded(true);
    } catch (err) {
      logSilentError("Could not load forgotten ideas", err);
      setForgottenError(true);
    } finally {
      setForgottenBusy(false);
    }
  }

  function daysSince(dateStr: string) {
    const parsed = Date.parse(dateStr);
    if (Number.isNaN(parsed)) return null;
    return Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
  }

  const traits = profile
    ? [
        { name: "Writing style", value: profile.writingStyle.tone },
        { name: "Reasoning", value: profile.reasoningPatterns.join(" + ") || "Still emerging" },
        { name: "Creativity index", value: `${Math.round(profile.writingStyle.metaphorDensity * 100)}% metaphor/idea density` },
        { name: "Decision style", value: profile.decisionStyle },
        { name: "Profile source", value: "Saved interests, documents, thoughts, and chat messages" },
      ]
    : [];

  return (
    <div className="space-y-12">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Cognitive Mirror</p>
            <h1 className="mt-2 h-display text-5xl md:text-6xl font-normal">
              A live model of <span className="text-gradient italic">how you think.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-foreground/65 leading-relaxed">
              Built from your saved interests, uploaded documents, conversations, and unfinished thoughts.
            </p>
          </div>
          <button
            onClick={() => load(true)}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full glass px-5 h-11 text-sm font-medium hover:-translate-y-0.5 transition-transform disabled:opacity-50"
          >
            {busy ? <Loader className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Rebuild mirror
          </button>
        </div>
      </Reveal>

      {busy && !profile && <div className="inline-flex items-center gap-2 text-sm text-foreground/60"><Loader className="h-4 w-4 animate-spin" /> Building your mirror...</div>}

      {profile && (
        <>
          <div className="grid gap-5 lg:grid-cols-5">
            <Reveal className="lg:col-span-2">
              <div className="rounded-3xl glass overflow-hidden p-7 relative h-full">
                <div className="absolute -top-32 -right-32 h-72 w-72 rounded-full bg-gradient-aurora opacity-40 blur-3xl animate-pulse-glow" />
                <div className="relative">
                  <span className="chip"><Brain className="h-3.5 w-3.5" /> Profile snapshot</span>
                  <div className="mt-6">
                    <motion.div className="mx-auto h-44 w-44 rounded-full bg-gradient-aurora animate-spin-slow bg-[length:200%_200%]" style={{ filter: "blur(0.5px)" }} />
                    <div className="text-center mt-6">
                      <div className="font-display text-2xl">{profile.archetype}</div>
                      <div className="text-sm text-foreground/60 mt-1">Dynamic cognitive archetype</div>
                    </div>
                  </div>
                  <p className="mt-6 text-sm text-foreground/70 leading-relaxed text-center">{profile.summary}</p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.1} className="lg:col-span-3">
              <div className="rounded-3xl glass p-7 h-full">
                <h3 className="font-semibold tracking-tight">Traits MIRROR AI has detected</h3>
                <p className="text-xs text-foreground/55 mt-1">Updated when you save interests or rebuild</p>
                <ul className="mt-6 divide-y divide-border/60">
                  {traits.map((t) => (
                    <li key={t.name} className="py-3.5 grid grid-cols-12 gap-3">
                      <span className="col-span-4 text-sm text-foreground/55">{t.name}</span>
                      <span className="col-span-8 text-sm text-foreground/90">{t.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <Reveal>
            <div className="rounded-3xl glass p-7">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold tracking-tight">Dominant interests</h3>
                <span className="text-xs text-foreground/55">{profile.dominantInterests.length} detected</span>
              </div>
              <div className="mt-6 space-y-4">
                {profile.dominantInterests.map((d) => (
                  <div key={d.label}>
                    <div className="text-sm">
                      <span>{d.label}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-foreground/5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.min(100, d.weight)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full bg-gradient-aurora bg-[length:200%_100%] animate-aurora-shift"
                      />
                    </div>
                  </div>
                ))}
                {!profile.dominantInterests.length && <p className="text-sm text-foreground/55">Save chat insights to start forming interests.</p>}
              </div>
            </div>
          </Reveal>

          <RevealStagger className="grid gap-5 md:grid-cols-3">
            {profile.predictions.map((p) => (
              <StaggerItem key={p.title}>
                <PredictCard title={p.title} body={p.body} />
              </StaggerItem>
            ))}
          </RevealStagger>
        </>
      )}

      <Reveal>
        <div className="rounded-3xl glass p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="chip"><Lightbulb className="h-3.5 w-3.5" /> Idea recovery</span>
              <h3 className="mt-4 font-semibold tracking-tight text-xl">Forgotten ideas</h3>
              <p className="mt-2 max-w-2xl text-sm text-foreground/65 leading-relaxed">
                Topics you touched briefly in chat or saved interests but have not revisited, surfaced by your Cognitive Mirror.
              </p>
            </div>
            <button
              onClick={loadForgottenIdeas}
              disabled={forgottenBusy}
              className="inline-flex items-center gap-2 rounded-full glass px-5 h-11 text-sm font-medium hover:-translate-y-0.5 transition-transform disabled:opacity-50"
            >
              {forgottenBusy ? <Loader className="h-4 w-4 animate-spin" /> : <Lightbulb className="h-4 w-4" />}
              {forgottenLoaded ? "Refresh forgotten ideas" : "Recover forgotten ideas"}
            </button>
          </div>

          {forgottenBusy && (
            <div className="mt-6 inline-flex items-center gap-2 text-sm text-foreground/60">
              <Loader className="h-4 w-4 animate-spin" />
              Scanning your interests and chat history...
            </div>
          )}

          {!forgottenBusy && forgottenLoaded && recoveryMessage && (
            <p className="mt-6 text-sm text-foreground/75 leading-relaxed">{recoveryMessage}</p>
          )}

          {!forgottenBusy && forgottenLoaded && forgottenIdeas.length > 0 && (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {forgottenIdeas.map((idea) => {
                const days = daysSince(idea.last_mentioned);
                return (
                  <div
                    key={`${idea.topic}-${idea.last_mentioned}`}
                    className="group rounded-2xl border border-border/60 bg-foreground/[0.02] p-5 transition hover:-translate-y-0.5 hover:border-border"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-semibold tracking-tight">{idea.topic}</h4>
                      {days != null && (
                        <span className="shrink-0 rounded-full bg-foreground/5 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-foreground/55">
                          {days}d ago
                        </span>
                      )}
                    </div>
                    {idea.last_mentioned && (
                      <p className="mt-1 text-xs text-foreground/50">Last mentioned {idea.last_mentioned}</p>
                    )}
                    {idea.original_context && (
                      <p className="mt-3 text-sm text-foreground/60 leading-relaxed line-clamp-2">
                        &ldquo;{idea.original_context}&rdquo;
                      </p>
                    )}
                    {idea.why_relevant_now && (
                      <p className="mt-3 text-sm text-foreground/80 leading-relaxed">{idea.why_relevant_now}</p>
                    )}
                    <Link
                      href="/workspace/chat"
                      className="mt-4 inline-flex items-center gap-2 text-sm text-foreground/75 transition hover:text-foreground"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Continue in chat
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {!forgottenBusy && forgottenLoaded && !forgottenIdeas.length && !forgottenError && (
            <p className="mt-6 text-sm text-foreground/55">
              No forgotten ideas yet. Save insights from Chat or keep conversing to build recovery signals.
            </p>
          )}
        </div>
      </Reveal>
    </div>
  );
}

function PredictCard({ title, body, chip }: { title: string; body: string; chip?: string }) {
  return (
    <div className="group relative rounded-3xl glass p-6 transition hover:-translate-y-1">
      <div className="flex items-center justify-between">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-foreground/5">
          <Compass className="h-4 w-4 text-foreground/80" />
        </span>
        {chip && <span className="text-[10px] uppercase tracking-[0.18em] text-foreground/50">{chip}</span>}
      </div>
      <h4 className="mt-4 font-semibold tracking-tight">{title}</h4>
      <p className="mt-2 text-sm text-foreground/70 leading-relaxed">{body}</p>
    </div>
  );
}
