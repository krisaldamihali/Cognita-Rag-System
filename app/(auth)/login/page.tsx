"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ActiveAccount = {
  name: string | null;
  email: string;
};

export default function LoginPage() {
  const r = useRouter();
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
    const res = await fetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: f.get("email"),
        password: f.get("password"),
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
        {/* aurora corner wash */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-gradient-aurora opacity-30 blur-3xl animate-pulse-glow" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-aurora-pink/30 blur-3xl" />

        <div className="relative">
          <button
            type="button"
            onClick={() => r.replace("/")}
            aria-label="Go back"
            className="mb-6 inline-flex h-9 w-9 items-center justify-center rounded-full bg-foreground/5 text-foreground/70 ring-1 ring-foreground/10 transition hover:bg-foreground/10 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <span className="chip">Welcome back</span>
          <h1 className="mt-5 h-display text-4xl leading-[1.08]">
            Step <span className="text-gradient italic">back into</span> your mind.
          </h1>
          <p className="mt-3 text-sm text-foreground/65 leading-relaxed">
            Cognita has been waiting. Your last thread is exactly where you left it.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-3">
            <Field icon={Mail} name="email" type="email" placeholder="you@domain.com" />
            <Field icon={Lock} name="password" type="password" placeholder="••••••••" />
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
              {busy ? (
                "Signing in…"
              ) : (
                <>Continue <ArrowRight className="h-4 w-4" /></>
              )}
            </Button>
          </form>

          <div className="my-6 divider-soft" />
          <p className="text-center text-sm text-foreground/65">
            New to Cognita?{" "}
            <Link href="/signup" className="text-foreground underline-offset-4 hover:underline">
              Create an account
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
        <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-gradient-aurora opacity-30 blur-3xl animate-pulse-glow" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-aurora-pink/30 blur-3xl" />

        <div className="relative space-y-5">
          <span className="chip">
            <CheckCircle2 className="h-3.5 w-3.5" /> Already signed in
          </span>
          <h1 className="h-display text-4xl leading-[1.08]">You are already inside Cognita.</h1>
          <p className="text-sm text-foreground/65 leading-relaxed">
            Signed in as <span className="font-medium text-foreground">{account.name || account.email}</span>
            {account.name ? ` (${account.email})` : ""}. Sign out from Settings before using another account.
          </p>
          <Button type="button" size="lg" className="w-full" onClick={onWorkspace}>
            Back to workspace <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
