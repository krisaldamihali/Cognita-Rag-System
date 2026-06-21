"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className = "",
  showWord = true,
  size = "md",
  href = "/",
}: {
  className?: string;
  showWord?: boolean;
  size?: "sm" | "md" | "lg";
  href?: string | null;
}) {
  const sizes = {
    sm: { box: "h-10 w-10",  text: "text-lg" },
    md: { box: "h-14 w-14",  text: "text-xl" },
    lg: { box: "h-20 w-20", text: "text-3xl" },
  }[size];

  const Mark = (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn("relative grid place-items-center overflow-hidden", sizes.box)}
        aria-hidden
      >
        <span className="grid h-full w-full place-items-center rounded-full border border-primary/30 bg-gradient-to-br from-primary/20 via-foreground/[0.06] to-background text-[0.45em] font-semibold text-primary shadow-[0_0_24px_hsl(var(--primary)/0.18)]">
          C
        </span>
      </span>
      {showWord && (
        <span className={cn("font-display tracking-tight leading-none", sizes.text)}>
          Cognita
        </span>
      )}
    </span>
  );

  if (href === null) return Mark;
  return (
    <Link href={href} className="inline-flex items-center">
      {Mark}
    </Link>
  );
}
