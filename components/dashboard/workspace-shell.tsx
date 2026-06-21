"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PanelLeft } from "lucide-react";
import { Sidebar } from "@/components/dashboard/sidebar";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function verifySession() {
      const res = await fetch("/api/account", { cache: "no-store" }).catch(() => null);
      if (!cancelled && (!res || res.status === 401)) {
        router.replace("/login");
      }
    }

    void verifySession();
    window.addEventListener("pageshow", verifySession);
    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", verifySession);
    };
  }, [router]);

  return (
    <div className="relative z-10 flex h-full min-h-0">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />

      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Show sidebar"
          className="fixed left-4 top-6 z-20 hidden items-center justify-center rounded-xl border border-border/50 bg-surface/80 p-2.5 text-foreground/70 shadow-sm backdrop-blur-md transition hover:bg-surface hover:text-foreground md:flex"
        >
          <PanelLeft className="h-4 w-4" />
        </button>
      )}

      <main
        data-lenis-prevent
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 transition-[padding,margin] duration-300 ease-in-out md:p-6 lg:p-7"
      >
        <div className="relative min-h-[calc(100vh-2rem)] overflow-hidden rounded-[28px] glass-strong transition-[min-height] duration-300 ease-in-out md:min-h-[calc(100vh-3rem)]">
          <span className="pointer-events-none absolute top-3 left-3 h-2 w-2 border-l border-t border-foreground/20" />
          <span className="pointer-events-none absolute top-3 right-3 h-2 w-2 border-r border-t border-foreground/20" />
          <span className="pointer-events-none absolute bottom-3 left-3 h-2 w-2 border-l border-b border-foreground/20" />
          <span className="pointer-events-none absolute bottom-3 right-3 h-2 w-2 border-r border-b border-foreground/20" />

          <div className="pointer-events-none absolute -top-32 -right-32 h-72 w-72 rounded-full bg-gradient-aurora opacity-20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-aurora-pink/15 blur-3xl" />

          <div className="relative p-8 md:p-12">{children}</div>
        </div>
      </main>
    </div>
  );
}
