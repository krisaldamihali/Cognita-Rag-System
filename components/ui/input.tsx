import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-12 w-full rounded-2xl px-4 text-sm text-foreground placeholder:text-foreground/40",
        "bg-surface/55 dark:bg-surface/45 backdrop-blur-xl",
        "border border-border/70 hover:border-border-strong/80",
        "transition-[background,border-color,box-shadow,transform] duration-300 ease-out-expo",
        "focus-visible:outline-none focus-visible:border-accent/60 focus-visible:bg-surface/80",
        "focus-visible:shadow-[0_0_0_4px_hsl(var(--ring)/0.18),0_18px_50px_-20px_hsl(var(--accent)/0.45)]",
        "disabled:opacity-50",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-foreground/40 resize-none",
        "bg-surface/55 dark:bg-surface/45 backdrop-blur-xl",
        "border border-border/70 hover:border-border-strong/80",
        "transition-[background,border-color,box-shadow] duration-300 ease-out-expo",
        "focus-visible:outline-none focus-visible:border-accent/60 focus-visible:bg-surface/80",
        "focus-visible:shadow-[0_0_0_4px_hsl(var(--ring)/0.18)]",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
