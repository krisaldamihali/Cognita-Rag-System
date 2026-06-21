"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileText, Loader, Search } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

type DocumentDetail = {
  id: string;
  title: string;
  mimeType: string;
  size: number;
  sourcePath: string;
  summary: string | null;
  status: string;
  createdAt: string;
  chunks: { id: string; ordinal: number; content: string; tokens: number }[];
};

export default function DocumentDetailPage() {
  const params = useParams<{ id: string }>();
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch(`/api/documents/${params.id}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).error ?? "Could not open document");
        return res.json();
      })
      .then((data) => setDocument(data.document))
      .catch((err) => {
        console.warn("[documents] Could not open document:", err);
        setError(err.message ?? "Could not open document");
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  const chunks = useMemo(() => {
    if (!document) return [];
    const needle = q.trim().toLowerCase();
    if (!needle) return document.chunks;
    return document.chunks.filter((chunk) => chunk.content.toLowerCase().includes(needle));
  }, [document, q]);

  return (
    <div className="space-y-8">
      <Reveal>
        <Link href="/workspace/documents" className="inline-flex items-center gap-2 text-sm text-foreground/60 hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to documents
        </Link>
      </Reveal>

      {loading && (
        <p className="inline-flex items-center gap-2 text-sm text-foreground/60">
          <Loader className="h-4 w-4 animate-spin" /> Opening document...
        </p>
      )}

      {document && (
        <>
          <Reveal>
            <div className="rounded-3xl glass p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Indexed document</p>
                  <h1 className="mt-2 break-words h-display text-3xl md:text-5xl font-normal">
                    {document.title}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-foreground/55">
                    <span>{formatBytes(document.size)}</span>
                    <span className="text-foreground/30">·</span>
                    <span>{document.chunks.length} chunks</span>
                    <span className="text-foreground/30">·</span>
                    <span>{document.mimeType || "unknown type"}</span>
                    <span className="text-foreground/30">·</span>
                    <span>{new Date(document.createdAt).toLocaleDateString()}</span>
                    <span className="text-foreground/30">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> {document.status.toLowerCase()}
                    </span>
                  </div>
                </div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-foreground/[0.05] ring-1 ring-foreground/[0.08]">
                  <FileText className="h-5 w-5 text-sky-300" />
                </span>
              </div>

              {document.summary && (
                <p className="mt-6 text-sm leading-7 text-foreground/70">
                  {document.summary}
                </p>
              )}

              <p className="mt-4 text-xs text-foreground/45">
                Original file download is not available because the app currently stores parsed indexed text, not the uploaded binary.
              </p>
            </div>
          </Reveal>

          <Reveal>
            <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/50 z-10" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search inside indexed chunks..."
                className="h-11 w-full rounded-2xl border border-border/70 bg-surface/55 backdrop-blur-xl pl-11 pr-4 text-sm placeholder:text-foreground/40 outline-none transition-colors focus:border-accent/60"
              />
            </div>
          </Reveal>

          <Reveal>
            <div className="space-y-3">
              {chunks.map((chunk) => (
                <article key={chunk.id} className="rounded-2xl glass p-5">
                  <div className="flex items-center justify-between gap-3 text-xs text-foreground/50">
                    <span>Chunk {chunk.ordinal + 1}</span>
                    <span>{chunk.tokens} tokens</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-foreground/80">
                    {chunk.content}
                  </p>
                </article>
              ))}
            </div>
          </Reveal>

          {!chunks.length && (
            <p className="text-sm text-foreground/55">No chunks match your search.</p>
          )}
        </>
      )}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
