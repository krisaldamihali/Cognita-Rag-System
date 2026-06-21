"use client";

import { useEffect, useState } from "react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

type Account = {
  name: string | null;
  email: string;
  accountType: string;
  createdAt: string;
};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/account", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setAccount(data.user);
        setName(data.user?.name ?? "");
      })
      .finally(() => setLoading(false));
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

  return (
    <>
      <div className="grid max-w-6xl gap-8">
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

      </div>
    </>
  );
}
