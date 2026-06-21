"use client";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Premium button system.
 *  - primary  : aurora gradient + inner highlight + glow on hover, magnetic feel
 *  - secondary: liquid glass, subtle border highlight
 *  - ghost    : invisible until hover, soft underlay
 *  - outline  : refined hairline
 *  - aurora   : warm-tone gradient (peach/pink/gold)
 *  - mono     : foreground-tinted, used in dashboard chrome
 */
const buttonVariants = cva(
  [
    "group relative inline-flex items-center justify-center gap-2 select-none",
    "rounded-full text-sm font-medium tracking-tight whitespace-nowrap",
    "transition-[transform,box-shadow,background,color,filter] duration-500 ease-out-expo",
    "focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none",
    "will-change-transform",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: [
          "text-white",
          "bg-gradient-aurora bg-[length:220%_220%]",
          "shadow-[0_14px_40px_-14px_hsl(var(--aurora-violet)/0.55),inset_0_1px_0_0_rgba(255,255,255,0.28)]",
          "hover:bg-[position:100%_0] hover:-translate-y-0.5",
          "hover:shadow-[0_22px_60px_-16px_hsl(var(--aurora-violet)/0.75),inset_0_1px_0_0_rgba(255,255,255,0.34)]",
          "active:translate-y-0",
        ].join(" "),
        secondary: [
          "glass text-foreground",
          "hover:-translate-y-0.5 hover:bg-foreground/[0.04]",
          "hover:shadow-[0_18px_50px_-16px_hsl(var(--foreground)/0.18)]",
        ].join(" "),
        ghost: "text-foreground/75 hover:text-foreground hover:bg-foreground/[0.05]",
        outline: "border border-border-strong/70 bg-transparent text-foreground hover:bg-foreground/[0.04]",
        aurora: [
          "text-white",
          "bg-gradient-aurora-warm bg-[length:220%_220%]",
          "shadow-[0_14px_40px_-14px_hsl(var(--aurora-pink)/0.55),inset_0_1px_0_0_rgba(255,255,255,0.3)]",
          "hover:bg-[position:100%_0] hover:-translate-y-0.5",
          "hover:shadow-[0_22px_60px_-16px_hsl(var(--aurora-pink)/0.75)]",
        ].join(" "),
        mono: "bg-foreground text-background hover:bg-foreground/90 hover:-translate-y-0.5",
        link: "text-foreground underline-offset-4 hover:underline px-0 h-auto",
      },
      size: {
        sm: "h-9  px-4 text-xs",
        md: "h-11 px-5",
        lg: "h-12 px-6 text-[15px]",
        xl: "h-14 px-8 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  withSheen?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, withSheen = true, children, ...props }, ref) => {
    const isGradient = variant === "primary" || variant === "aurora";
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), "overflow-hidden", className)}
        {...props}
      >
        {/* sheen */}
        {withSheen && isGradient && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 transition-all duration-700 ease-out-expo group-hover:translate-x-full group-hover:opacity-100"
          />
        )}
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      </button>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
