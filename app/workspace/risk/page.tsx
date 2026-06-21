"use client";

import { useEffect, useState } from "react";
import { FileText, Shield, Sparkles, Loader } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { markdownToHtml } from "@/lib/markdown-html";

type Doc = {
  id: string;
  title: string;
  summary: string | null;
  _count?: { chunks: number };
};

type DocDetail = Doc & {
  chunks: { content: string; ordinal: number }[];
};

export default function RiskPage() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [report, setReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState<"a" | "b" | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/documents", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setDocs(data.documents ?? []))
      .catch(() => null);
  }, []);

  async function loadDocumentInto(side: "a" | "b", id: string) {
    if (!id) return;
    setLoadingDoc(side);
    setError(null);
    const res = await fetch(`/api/documents/${id}`, { cache: "no-store" });
    setLoadingDoc(null);
    if (!res.ok) {
      console.warn("[risk] Could not load document:", await res.json().catch(() => null));
      return;
    }
    const doc: DocDetail = (await res.json()).document;
    const text = [
      `Document: ${doc.title}`,
      doc.summary ? `Summary: ${doc.summary}` : "",
      "Relevant indexed text:",
      ...doc.chunks.slice(0, 6).map((chunk) => chunk.content),
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 12000);

    if (side === "a") setA(text);
    else setB(text);
  }

  async function run() {
    setLoading(true);
    setError(null);
    setReport(null);
    const res = await fetch("/api/mirror/risk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ a, b }),
    });
    setLoading(false);
    if (!res.ok) {
      console.warn("[risk] Documents comparison failed:", await res.json().catch(() => null));
      return;
    }
    setReport((await res.json()).report);
  }

  return (
    <div className="space-y-8">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Compare Documents</p>
        <h1 className="mt-2 h-display text-5xl font-normal">
          Two ideas, <span className="text-gradient italic">one honest mirror.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-foreground/65 leading-relaxed">
        Compare two documents side by side using your Cognitive Mirror as context.
        </p>
      </Reveal>

      <Reveal className="w-full">
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <label className="rounded-2xl border border-border/70 bg-surface/50 p-3">
            <span className="mb-2 flex items-center gap-2 text-xs text-foreground/55">
              <FileText className="h-3.5 w-3.5" /> Use document A
            </span>
            <select
              disabled={loadingDoc === "a"}
              onChange={(event) => loadDocumentInto("a", event.target.value)}
              className="h-10 w-full rounded-xl border border-border/70 bg-background/40 px-3 text-sm text-foreground outline-none focus:border-accent/60"
              defaultValue=""
            >
              <option value="">Choose a document...</option>
              {docs.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
          </label>

          <label className="rounded-2xl border border-border/70 bg-surface/50 p-3">
            <span className="mb-2 flex items-center gap-2 text-xs text-foreground/55">
              <FileText className="h-3.5 w-3.5" /> Use document B
            </span>
            <select
              disabled={loadingDoc === "b"}
              onChange={(event) => loadDocumentInto("b", event.target.value)}
              className="h-10 w-full rounded-xl border border-border/70 bg-background/40 px-3 text-sm text-foreground outline-none focus:border-accent/60"
              defaultValue=""
            >
              <option value="">Choose a document...</option>
              {docs.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <textarea
            value={a}
            onChange={(e) => setA(e.target.value)}
            rows={7}
            className="block min-h-48 w-full min-w-0 resize-y rounded-2xl border border-border/70 bg-surface/80 p-4 text-sm leading-relaxed text-foreground caret-accent placeholder:text-foreground/40 outline-none transition-colors focus:border-accent/60"
            placeholder="Idea, project, or document A"
          />
          <textarea
            value={b}
            onChange={(e) => setB(e.target.value)}
            rows={7}
            className="block min-h-48 w-full min-w-0 resize-y rounded-2xl border border-border/70 bg-surface/80 p-4 text-sm leading-relaxed text-foreground caret-accent placeholder:text-foreground/40 outline-none transition-colors focus:border-accent/60"
            placeholder="Idea, project, or document B"
          />
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={run} disabled={loading || !a.trim() || !b.trim()}>
            {loading ? <Loader className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            {loading ? "Analyzing..." : "Analyze"}
          </Button>
        </div>
      </Reveal>

      {report && (
        <Reveal>
          <div className="rounded-3xl glass p-7">
            <div className="text-xs text-foreground/55 flex items-center gap-1.5 mb-4">
              <Sparkles className="h-3.5 w-3.5" /> MIRROR AI comparison report
            </div>
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-foreground/85 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: markdownToHtml(report) }}
            />
          </div>
        </Reveal>
      )}
    </div>
  );
}
