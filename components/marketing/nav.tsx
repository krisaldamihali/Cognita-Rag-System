"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { Magnetic } from "@/components/motion/magnetic";

const links = [
  { href: "/#product",   label: "Product" },
  { href: "/#mirror",    label: "Cognitive Mirror" },
  { href: "/#workspace", label: "Workspace" },
  { href: "/#stories",   label: "Story" },
  { href: "/faq",        label: "FAQ" },
];

export function MarketingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    let mounted = true;

    fetch("/api/account", { cache: "no-store" })
      .then((res) => {
        if (mounted) setIsSignedIn(res.ok);
      })
      .catch(() => {
        if (mounted) setIsSignedIn(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <motion.div
        initial={{ y: -32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className={[
          "mx-auto mt-4 flex max-w-[1180px] items-center justify-between px-4 py-2.5",
          "rounded-full transition-[background,box-shadow,border-color,backdrop-filter,padding] duration-700 ease-out-expo",
          scrolled
            ? "glass shadow-[0_18px_60px_-24px_hsl(var(--foreground)/0.25)]"
            : "bg-transparent border border-transparent",
        ].join(" ")}
      >
        <Logo size="sm" href={isSignedIn ? "/workspace" : "/"} />

        <nav
          className="hidden md:flex items-center gap-1 relative"
          onMouseLeave={() => setActive(null)}
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onMouseEnter={() => setActive(l.href)}
              className="relative px-3.5 py-2 text-sm text-foreground/70 hover:text-foreground transition-colors"
            >
              {active === l.href && (
                <motion.span
                  layoutId="nav-hover"
                  className="absolute inset-0 rounded-full bg-foreground/[0.06] -z-0"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className="relative">{l.label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <Link href="/login" className="hidden sm:inline-flex">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
          <Magnetic strength={0.25}>
            <Link href="/signup">
              <Button size="sm">Start free</Button>
            </Link>
          </Magnetic>
          <button
            className="md:hidden ml-1 grid h-10 w-10 place-items-center rounded-full glass"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden mx-4 mt-3 glass-strong rounded-3xl p-3 flex flex-col"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-sm hover:bg-foreground/5"
              >
                {l.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
