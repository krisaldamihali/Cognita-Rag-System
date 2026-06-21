import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "aurora" | "outline" | "soft" | "live";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight",
        variant === "default" && "glass text-foreground/85",
        variant === "soft" && "bg-foreground/[0.06] text-foreground/80 border border-border/60",
        variant === "outline" && "border border-border-strong/70 text-foreground/75",
        variant === "aurora" &&
          "text-white bg-gradient-aurora bg-[length:220%_220%] animate-aurora-shift shadow-[0_8px_24px_-10px_hsl(var(--aurora-violet)/0.65)]",
        variant === "live" &&
          "relative pl-5 pr-3 text-foreground/80 border border-border/70 before:absolute before:left-2 before:top-1/2 before:-translate-y-1/2 before:h-1.5 before:w-1.5 before:rounded-full before:bg-emerald-400 before:shadow-[0_0_10px_2px_rgba(74,222,128,0.6)]",
        className,
      )}
      {...props}
    />
  );
}
