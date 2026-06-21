"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun } from "lucide-react";

/**
 * Cinematic Sun ⇄ Moon morph with a soft cinematic halo.
 * Halo shifts hue depending on the current theme.
 */
export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const isDark = mounted && (resolvedTheme ?? theme) === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
      className={`group relative grid h-10 w-10 place-items-center rounded-full glass overflow-hidden transition-transform duration-500 ease-out-expo hover:-translate-y-0.5 ${className}`}
    >
      {/* halo */}
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full"
        animate={{
          background: isDark
            ? "radial-gradient(circle at 50% 50%, hsl(252 95% 75% / 0.45), transparent 65%)"
            : "radial-gradient(circle at 50% 50%, hsl(40 95% 75% / 0.55), transparent 65%)",
        }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* halo glow ring */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          boxShadow: isDark
            ? "0 0 30px -4px hsl(268 92% 75% / 0.6)"
            : "0 0 30px -4px hsl(40 95% 70% / 0.6)",
        }}
      />
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -45, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 45, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative text-foreground"
          >
            <Moon className="h-[15px] w-[15px]" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 45, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: -45, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative text-foreground"
          >
            <Sun className="h-[15px] w-[15px]" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
