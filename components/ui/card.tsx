"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Premium card system.
 *  - <Card> default: liquid glass surface
 *  - variant="elevated": opaque elevated surface with ambient shadow
 *  - variant="aurora": glass with aurora wash
 *  - variant="outline": hairline border, no fill
 */
type CardVariant = "glass" | "elevated" | "aurora" | "outline";

export const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { variant?: CardVariant; interactive?: boolean }
>(({ className, variant = "glass", interactive, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "relative overflow-hidden rounded-3xl",
      variant === "glass" && "glass p-6",
      variant === "elevated" && "card-elevated p-6",
      variant === "aurora" && "glass-aurora p-6",
      variant === "outline" && "border border-border-strong/60 p-6 bg-transparent",
      interactive &&
        "transition-all duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-deep cursor-pointer",
      className,
    )}
    {...props}
  />
));
Card.displayName = "Card";

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 mb-4", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-lg font-semibold tracking-tight", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm text-foreground/65 leading-relaxed", className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-sm text-foreground/80 leading-relaxed", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-6 flex items-center justify-between gap-2", className)} {...props} />;
}
