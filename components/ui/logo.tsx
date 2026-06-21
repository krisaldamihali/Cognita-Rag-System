"use client";

import Link from "next/link";
import Image from "next/image";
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
        <Image
          src="/logo.png"
          alt="Cognita logo"
          fill
          className="object-contain"
        />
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
