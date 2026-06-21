"use client";
import { motion } from "framer-motion";

export function TextMarquee({
  items,
  speed = 38,
  className = "",
}: {
  items: string[];
  speed?: number;
  className?: string;
}) {
  const row = [...items, ...items];
  return (
    <div className={`relative w-full overflow-hidden mask-fade-x ${className}`}>
      <motion.div
        className="flex gap-14 whitespace-nowrap"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: speed, ease: "linear", repeat: Infinity }}
      >
        {row.map((t, i) => (
          <span
            key={i}
            className="font-display text-5xl md:text-6xl tracking-[-0.02em] text-foreground/35 select-none"
          >
            {t}
            <span className="ml-12 text-aurora-violet/60">✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}
