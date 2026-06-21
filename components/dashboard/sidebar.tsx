"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Sparkles, MessageSquare, FileText, Brain, Network,
  Lightbulb, Settings, Shield, ImageIcon, PanelLeftClose,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Logo } from "@/components/ui/logo";

const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/workspace",                icon: Sparkles,      label: "Today" },
      { href: "/workspace/chat",           icon: MessageSquare, label: "Chat" },
      { href: "/workspace/documents",      icon: FileText,      label: "Documents" },
      { href: "/workspace/image-analysis", icon: ImageIcon, label: "Image analysis" },
    ],
  },
  {
    label: "Cognitive Mirror",
    items: [
      { href: "/workspace/mirror",     icon: Brain,      label: "Profile" },
      { href: "/workspace/graph",      icon: Network,    label: "Knowledge graph" },
      { href: "/workspace/continue",   icon: Lightbulb,  label: "Continue my thought" },
      { href: "/workspace/risk",       icon: Shield,     label: "Compare documents" },
    ],
  },
];

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const path = usePathname();

  return (
    <aside
      className={`hidden h-screen min-h-0 shrink-0 flex-col gap-4 overflow-hidden transition-[width,padding,opacity] duration-300 ease-in-out md:flex ${
        collapsed ? "w-0 p-0 opacity-0 pointer-events-none" : "w-64 p-4 opacity-100 lg:w-72"
      }`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-2 pt-2">
        <Logo size="md" href={null} />
        <button
          type="button"
          onClick={onToggle}
          aria-label="Hide sidebar"
          className="shrink-0 rounded-lg p-1.5 text-foreground/50 transition hover:bg-foreground/[0.06] hover:text-foreground"
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </button>
      </div>

      <nav data-lenis-prevent className="mt-1 min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1 no-scrollbar">
        {groups.map((g) => (
          <div key={g.label}>
            <div className="px-3 mb-2 text-[10px] uppercase tracking-[0.22em] text-foreground/45">
              {g.label}
            </div>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = path === it.href;

                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className={`group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition ${
                        active
                          ? "text-foreground"
                          : "text-foreground/72 hover:text-foreground hover:bg-foreground/[0.04]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="side-active"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-foreground/[0.10] to-foreground/[0.02] ring-1 ring-foreground/[0.10]"
                          transition={{ type: "spring", stiffness: 320, damping: 30 }}
                        />
                      )}
                      {active && (
                        <motion.span
                          layoutId="side-glow"
                          className="absolute -left-3 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-gradient-to-b from-aurora-violet to-aurora-pink"
                        />
                      )}
                      <it.icon className="relative h-4 w-4 shrink-0" />
                      <span className="relative truncate">{it.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 rounded-2xl glass p-3 flex items-center justify-between">
        <Link href="/workspace/settings" className="flex items-center gap-2 text-sm text-foreground/75 hover:text-foreground">
          <Settings className="h-4 w-4" /> Settings
        </Link>
        <ThemeSwitcher />
      </div>
    </aside>
  );
}
