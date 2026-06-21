"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Reveal } from "@/components/motion/reveal";
import { FileText, Loader, Network, RefreshCw, Sparkles } from "lucide-react";
import type { GraphEdgeInput, GraphNodeInput } from "@/components/three/semantic-graph";
import { GRAPH_LEGEND_ITEMS, GRAPH_NODE_COLORS } from "@/lib/graph-node-style";

const SemanticGraph = dynamic(
  () => import("@/components/three/semantic-graph").then((m) => m.SemanticGraph),
  { ssr: false, loading: () => <div className="h-[520px] rounded-3xl glass" /> },
);

type GraphData = {
  nodes: (GraphNodeInput & { source?: string; group?: string; documentId?: string })[];
  edges: GraphEdgeInput[];
  clusters: { label: string; weight: number; documents: string[] }[];
  documentGroups: Record<string, { count: number; chunks: number; documents: { id: string; title: string; chunks: number }[] }>;
  stats: { nodes: number; storedNodes: number; documents: number; interests: number; edges: number; concepts: number };
};

export default function GraphPage() {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [rebuilding, setRebuilding] = useState(false);

  const loadGraph = useCallback(async (rebuild = false) => {
    setLoading(true);
    try {
      const url = rebuild ? "/api/graph?rebuild=1" : "/api/graph";
      const res = await fetch(url, { cache: "no-store" });
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  async function handleRebuild() {
    setRebuilding(true);
    try {
      await fetch("/api/graph", { method: "POST" });
      await loadGraph(false);
    } finally {
      setRebuilding(false);
    }
  }

  const documentTitleList = data
    ? (() => {
        const fromNodes = data.nodes.filter((n) => n.kind === "document").map((n) => n.label);
        if (fromNodes.length) return fromNodes;
        return Object.values(data.documentGroups).flatMap((g) => g.documents.map((d) => d.title));
      })()
    : [];

  return (
    <div className="space-y-8">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Knowledge graph</p>
            <h1 className="mt-2 h-display text-5xl font-normal">
              Your <span className="text-gradient italic">living map</span> of relationships.
            </h1>
            <p className="mt-4 max-w-2xl text-foreground/65 leading-relaxed">
              Cognita identifies key topics across your documents, connects related ideas, and helps you explore shared concepts throughout your library.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRebuild}
            disabled={rebuilding || loading}
            className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-surface/60 px-4 py-2 text-sm text-foreground/80 hover:bg-surface/90 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${rebuilding ? "animate-spin" : ""}`} />
            {rebuilding ? "Rebuilding graph..." : "Rebuild graph"}
          </button>
        </div>
      </Reveal>

      {loading && (
        <p className="inline-flex items-center gap-2 text-sm text-foreground/60">
          <Loader className="h-4 w-4 animate-spin" /> Loading graph signals...
        </p>
      )}

      {data && (
        <div className="grid gap-5 lg:grid-cols-4">
          <Reveal className="lg:col-span-3">
            <div
              className="rounded-3xl overflow-hidden min-h-[520px] relative isolate overscroll-contain"
              style={{
                background: "linear-gradient(135deg, hsl(236 45% 6%) 0%, hsl(248 40% 8%) 50%, hsl(260 38% 7%) 100%)",
                boxShadow: "0 0 0 1px hsl(248 60% 30% / 0.25), 0 32px 80px -20px hsl(252 80% 20% / 0.5), inset 0 1px 0 hsl(255 60% 60% / 0.08)",
              }}
            >
              {/* aurora ambient glows */}
              <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[hsl(268_92%_70%/0.12)] blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[hsl(210_95%_70%/0.10)] blur-3xl" />
              <div className="pointer-events-none absolute top-1/2 left-1/3 h-48 w-48 rounded-full bg-[hsl(322_90%_72%/0.07)] blur-3xl" />

              {data.stats.nodes > 0 ? (
                <SemanticGraph
                  className="absolute inset-0 z-0"
                  graphNodes={data.nodes}
                  graphEdges={data.edges}
                  documentTitles={documentTitleList}
                  interactive
                />
              ) : (
                <div className="grid h-full place-items-center p-8 text-center">
                  <div>
                    <Network className="mx-auto h-8 w-8 text-foreground/55" />
                    <p className="mt-3 text-sm text-foreground/65">
                      No graph nodes yet. Upload documents with extracted chunks, then rebuild the graph.
                    </p>
                  </div>
                </div>
              )}

              {/* top bar */}
              <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] text-white/80"
                style={{ background: "hsl(248 40% 12% / 0.85)", border: "1px solid hsl(255 60% 50% / 0.2)", backdropFilter: "blur(12px)" }}>
                <Sparkles className="h-3 w-3 text-aurora-violet" /> Real workspace signals
              </div>
              <div className="pointer-events-none absolute top-4 right-4 z-10 rounded-full px-3 py-1.5 text-[11px] text-white/50"
                style={{ background: "hsl(248 40% 10% / 0.7)", border: "1px solid hsl(255 60% 40% / 0.15)", backdropFilter: "blur(12px)" }}>
                Drag = rotate · Scroll = zoom · Right-drag = pan
              </div>

              {/* legend */}
              <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex flex-col gap-2">
                <div className="rounded-2xl px-4 py-3"
                  style={{ background: "hsl(248 40% 8% / 0.88)", border: "1px solid hsl(255 60% 40% / 0.18)", backdropFilter: "blur(16px)" }}>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 mb-2.5">Legend</p>
                  <ul className="space-y-2">
                    {GRAPH_LEGEND_ITEMS.map((item) => (
                      <li key={item.category} className="flex items-center gap-2.5 text-[11px] text-white/70">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: GRAPH_NODE_COLORS[item.category],
                            boxShadow: `0 0 8px ${GRAPH_NODE_COLORS[item.category]}`,
                          }}
                        />
                        {item.label}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-[11px] text-white/40 px-1">
                  {data.stats.nodes} nodes · {data.stats.edges} edges · {data.stats.concepts} topics · {data.stats.documents} docs
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-3xl glass p-6 space-y-4">
              <h3 className="font-semibold tracking-tight">Topic clusters</h3>
              {data.clusters.length ? (
                data.clusters.map((cluster, i) => (
                  <div key={`${cluster.label}-${i}`} className="space-y-1">
                    <div className="flex items-center gap-3 text-sm">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{
                          background: `hsl(${(i * 47) % 360} 80% 65%)`,
                          boxShadow: `0 0 12px hsl(${(i * 47) % 360} 80% 65% / 0.6)`,
                        }}
                      />
                      <span className="text-foreground/85">{cluster.label}</span>
                      <span className="ml-auto text-xs text-foreground/45">{cluster.weight}%</span>
                    </div>
                    {cluster.documents.length > 0 && (
                      <p className="pl-5 text-xs text-foreground/50 truncate">
                        {cluster.documents.slice(0, 2).join(" · ")}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-foreground/55">No topic clusters yet. Rebuild after uploading documents.</p>
              )}
              <div className="pt-3 border-t border-border/60 text-xs text-foreground/55">
                Clusters come from Gemini-extracted concepts linked to your documents.
              </div>
            </div>
          </Reveal>
        </div>
      )}

      {data && data.nodes.length > 0 && (
        <Reveal>
          <div className="rounded-3xl glass p-6">
            <h3 className="font-semibold tracking-tight">Graph nodes</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {data.nodes.slice(0, 12).map((node) => (
                <div key={`${node.kind}-${node.id}`} className="rounded-2xl border border-border/60 bg-surface/40 p-4">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-foreground/45">
                    <FileText className="h-3.5 w-3.5" /> {node.kind}
                  </div>
                  <div className="mt-2 text-sm text-foreground/90">{node.label}</div>
                  <div className="mt-1 text-xs text-foreground/50">{node.source}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}
