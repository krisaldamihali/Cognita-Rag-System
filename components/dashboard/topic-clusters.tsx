"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { GROUP_META } from "@/lib/interests/group-icons";
import { formatInterestTitle } from "@/lib/interests/format";
import type { InterestGroup } from "@/lib/interests/categorize";

export type InterestCluster = {
  group: InterestGroup;
  count: number;
  items: { id: string; title: string; excerpt: string }[];
};

export function TopicClustersSection({ clusters }: { clusters: InterestCluster[] }) {
  return (
    <Reveal>
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-semibold tracking-tight text-xl">Your topic clusters</h2>
          <p className="mt-1 text-sm text-foreground/55">
            Interests grouped by theme — each cluster reflects what you saved and explored.
          </p>
        </div>
        <Link
          href="/workspace/interests"
          className="hidden sm:inline-flex shrink-0 items-center gap-1 text-xs text-foreground/60 hover:text-foreground transition"
        >
          All interests <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {clusters.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {clusters.map((cluster, i) => {
            const meta = GROUP_META[cluster.group];
            const Icon = meta.icon;
            return (
              <motion.article
                key={cluster.group}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-3xl glass p-6 relative overflow-hidden group hover:-translate-y-0.5 transition"
              >
                <div className="pointer-events-none absolute -top-16 -right-16 h-32 w-32 rounded-full bg-aurora-violet/10 blur-2xl" />
                <div className="relative flex items-start gap-4">
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ring-1 ${meta.ring}`}
                  >
                    <Icon className={`h-5 w-5 ${meta.tint}`} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold tracking-tight">{cluster.group}</h3>
                      <span className="text-xs font-mono text-foreground/50">{cluster.count}</span>
                    </div>
                    <p className="mt-1 text-xs text-foreground/55 leading-relaxed">{meta.blurb}</p>
                  </div>
                </div>

                <ul className="relative mt-5 space-y-2">
                  {cluster.items.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl bg-foreground/[0.04] px-3 py-2 text-sm text-foreground/85 line-clamp-1"
                    >
                      {formatInterestTitle(item.title, item.excerpt)}
                    </li>
                  ))}
                </ul>

                {cluster.count > cluster.items.length && (
                  <p className="relative mt-3 text-[11px] text-foreground/45">
                    +{cluster.count - cluster.items.length} more in this cluster
                  </p>
                )}

                <Link
                  href="/workspace/interests"
                  className="relative mt-4 inline-flex items-center gap-1 text-xs text-accent hover:underline"
                >
                  Open cluster <ArrowRight className="h-3 w-3" />
                </Link>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl glass p-8 text-center">
          <p className="text-sm text-foreground/55">
            No topic clusters yet. Save insights from Chat to see them grouped here.
          </p>
          <Link
            href="/workspace/chat"
            className="mt-4 inline-flex items-center gap-1 text-sm text-accent hover:underline"
          >
            Go to chat <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </Reveal>
  );
}
