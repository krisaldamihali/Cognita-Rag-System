"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Mail, Lock, User as UserIcon, Building2, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Mode = "INDIVIDUAL" | "ORGANIZATION";
type ActiveAccount = {
  name: string | null;
  email: string;
};

export default function SignupPage() {
  const r = useRouter();
  const [mode, setMode] = useState<Mode>("INDIVIDUAL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingAccount, setCheckingAccount] = useState(true);
  const [activeAccount, setActiveAccount] = useState<ActiveAccount | null>(null);

  useEffect(() => {
    let mounted = true;

    fetch("/api/account", { cache: "no-store" })
      .then(async (res) => {
        if (!mounted) return;
        if (!res.ok) {
          setCheckingAccount(false);
          return;
        }

        const data = await res.json();
        setActiveAccount(data.user ?? null);
        window.setTimeout(() => {
          if (mounted) r.replace("/workspace");
        }, 2200);
      })
      .catch(() => {
        if (mounted) setCheckingAccount(false);
      });

    return () => {
      mounted = false;
    };
  }, [r]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        name: f.get("name"),
        email: f.get("email"),
        password: f.get("password"),
        accountType: mode,
        organizationName: mode === "ORGANIZATION" ? f.get("organizationName") : undefined,
      }),
      headers: { "Content-Type": "application/json" },
    });
    setBusy(false);
    if (res.ok) {
      r.replace("/workspace");
      r.refresh();
    } else setError((await res.json()).error ?? "Something went wrong");
  }

  if (checkingAccount && !activeAccount) {
    return <div className="h-48 w-full max-w-md" />;
  }

  if (activeAccount) {
    return <AlreadySignedIn account={activeAccount} onWorkspace={() => r.replace("/workspace")} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 22, filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md"
    >
      <div className="rounded-[32px] glass-strong p-9 md:p-12 shadow-deep ring-1 ring-foreground/5 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-gradient-aurora opacity-35 blur-3xl animate-pulse-glow" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-aurora-pink/35 blur-3xl" />

        <div className="relative">
          <span className="chip-aurora"><Sparkles className="h-3.5 w-3.5" /> Begin your cognitive journey</span>
          <h1 className="mt-5 h-display text-4xl leading-[1.08]">
            Create the <span className="text-gradient italic">space</span> for your mind.
          </h1>
          <p className="mt-3 text-sm text-foreground/65 leading-relaxed">
            A few seconds. No credit card. Your thinking, externalized.
          </p>

          {/* mode toggle */}
          <div className="mt-7 grid grid-cols-2 gap-2 p-1 rounded-2xl bg-foreground/[0.04] border border-border/60">
            {(["INDIVIDUAL", "ORGANIZATION"] as Mode[]).map((m) => {
              const active = mode === m;
              const Icon = m === "INDIVIDUAL" ? UserIcon : Building2;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="relative flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition"
                >
                  {active && (
                    <motion.span
                      layoutId="mode-pill"
                      className="absolute inset-0 rounded-xl bg-gradient-aurora shadow-[0_10px_28px_-8px_hsl(var(--aurora-violet)/0.65)]"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span
                    className={`relative flex items-center gap-2 ${
                      active ? "text-white" : "text-foreground/70"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m === "INDIVIDUAL" ? "Individual" : "Organization"}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            <Field icon={UserIcon} name="name" placeholder="Your full name" />
            <AnimatePresence>
              {mode === "ORGANIZATION" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Field icon={Building2} name="organizationName" placeholder="Organization name" />
                </motion.div>
              )}
            </AnimatePresence>
            <Field icon={Mail} name="email" type="email" placeholder="you@domain.com" />
            <Field icon={Lock} name="password" type="password" placeholder="At least 8 characters" minLength={8} />
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xs text-red-400/90"
              >
                {error}
              </motion.p>
            )}
            <Button type="submit" size="lg" className="w-full mt-2" disabled={busy}>
              {busy ? "Creating your space…" : (
                <>Create my workspace <ArrowRight className="h-4 w-4" /></>
              )}
            </Button>
            <p className="text-[11px] text-center text-foreground/55 leading-relaxed mt-3">
              By creating an account you agree to our gentle, human-readable terms.
            </p>
          </form>

          <div className="my-6 divider-soft" />
          <p className="text-center text-sm text-foreground/65">
            Already here?{" "}
            <Link href="/login" className="text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function Field({ icon: Icon, ...props }: any) {
  return (
    <div className="relative">
      <Icon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/50 z-10" />
      <Input className="pl-11" {...props} required />
    </div>
  );
}

function AlreadySignedIn({ account, onWorkspace }: { account: ActiveAccount; onWorkspace: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22, filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md"
    >
      <div className="rounded-[32px] glass-strong p-9 md:p-12 shadow-deep ring-1 ring-foreground/5 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-gradient-aurora opacity-35 blur-3xl animate-pulse-glow" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-aurora-pink/35 blur-3xl" />

        <div className="relative space-y-5">
          <span className="chip-aurora">
            <CheckCircle2 className="h-3.5 w-3.5" /> Account active
          </span>
          <h1 className="h-display text-4xl leading-[1.08]">You already have an active session.</h1>
          <p className="text-sm text-foreground/65 leading-relaxed">
            You are signed in as <span className="font-medium text-foreground">{account.name || account.email}</span>
            {account.name ? ` (${account.email})` : ""}. Sign out first, then try again to create or use another account.
          </p>
          <Button type="button" size="lg" className="w-full" onClick={onWorkspace}>
            Back to workspace <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
