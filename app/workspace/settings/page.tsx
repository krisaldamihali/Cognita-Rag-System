"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader, Maximize2, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";

type Account = {
  name: string | null;
  email: string;
  accountType: string;
  createdAt: string;
};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const fullscreenVideoRef = useRef<HTMLVideoElement>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    fetch("/api/account", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setAccount(data.user);
        setName(data.user?.name ?? "");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function save() {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setSaving(false);
    if (!res.ok) {
      setMessage("Could not save account.");
      return;
    }
    const data = await res.json();
    setAccount(data.user);
    setMessage("Account updated.");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  function openVideoFullscreen() {
    setVideoOpen(true);
  }

  useEffect(() => {
    if (!videoOpen) return;
    const video = fullscreenVideoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    void video.play().catch((error) => console.warn("[settings] Could not autoplay video:", error));
  }, [videoOpen]);

  useEffect(() => {
    if (!videoOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        fullscreenVideoRef.current?.pause();
        setVideoOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [videoOpen]);

  return (
    <>
      <div className="grid max-w-6xl gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,0.82fr)]">
        <div className="space-y-10 max-w-2xl">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Settings</p>
        <h1 className="mt-2 h-display text-5xl font-normal">Your account</h1>
      </Reveal>

      {loading && (
        <p className="inline-flex items-center gap-2 text-sm text-foreground/60">
          <Loader className="h-4 w-4 animate-spin" /> Loading account...
        </p>
      )}

      {account && (
        <Reveal>
          <div className="rounded-3xl glass p-7 space-y-4">
            <h3 className="font-semibold tracking-tight">Profile</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
              <Input value={account.email} placeholder="Email" type="email" disabled />
            </div>
            <div className="text-xs text-foreground/55">
              {account.accountType.toLowerCase()} account · joined {new Date(account.createdAt).toLocaleDateString()}
            </div>
            {message && <p className="text-xs text-foreground/60">{message}</p>}
            <div className="flex justify-end">
              <Button variant="secondary" onClick={save} disabled={saving}>
                {saving && <Loader className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </div>
        </Reveal>
      )}

      <Reveal>
        <div className="rounded-3xl glass p-7 space-y-4">
          <h3 className="font-semibold tracking-tight">Appearance</h3>
          <div className="flex gap-2">
            {["light", "dark", "system"].map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`rounded-2xl px-4 py-2 text-sm capitalize ${theme === t ? "bg-foreground/8" : "hover:bg-foreground/5"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal>
        <div className="rounded-3xl glass p-7 space-y-4">
          <h3 className="font-semibold tracking-tight">Cognitive Mirror</h3>
          <p className="text-sm text-foreground/70 leading-relaxed">
            Your mirror grows from saved interests, uploaded documents, conversations, and thought events.
          </p>
          <Button variant="outline" onClick={() => router.push("/workspace/mirror")}>Open mirror</Button>
        </div>
      </Reveal>

      <Reveal>
        <div className="rounded-3xl glass p-7 space-y-4 border border-rose-400/20">
          <h3 className="font-semibold tracking-tight text-rose-400">Session</h3>
          <Button variant="outline" onClick={logout}>Sign out</Button>
        </div>
      </Reveal>
        </div>

        <Reveal>
          <button
            type="button"
            onClick={openVideoFullscreen}
            className="group relative hidden w-fit overflow-hidden rounded-[32px] border border-border/60 bg-surface/30 text-left shadow-deep transition hover:-translate-y-1 hover:border-primary/40 xl:mt-[7.75rem] xl:block"
            aria-label="Open settings video"
          >
            <video
              src="/settings-demo.mp4"
              className="h-auto max-h-[560px] w-auto max-w-[min(34vw,420px)] object-contain opacity-70 transition duration-500 group-hover:opacity-85"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-background/45 via-background/20 to-background/70" />
            <div className="absolute inset-0 flex flex-col justify-between p-7">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-white/80 backdrop-blur-md">
                <Maximize2 className="h-3.5 w-3.5" /> Preview
              </span>
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/20 backdrop-blur-md transition group-hover:scale-105">
                <Play className="ml-1 h-6 w-6" />
              </span>
            </div>
          </button>
        </Reveal>
      </div>

      {mounted && videoOpen && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black">
          <video
            ref={fullscreenVideoRef}
            src="/settings-demo.mp4"
            className="h-screen w-screen object-contain"
            playsInline
            autoPlay
            onEnded={() => setVideoOpen(false)}
          />
        </div>,
        document.body,
      )}
    </>
  );
}
