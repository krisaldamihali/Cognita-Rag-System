"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Upload, FileText, Search, Loader, CheckCircle2, AlertTriangle,
  ArrowRight, Trash2, Folder, Bookmark,
} from "lucide-react";
import { Reveal, RevealStagger, StaggerItem } from "@/components/motion/reveal";
import {
  formatUploadLimitMessage,
  isFileTooLarge,
  MAX_UPLOAD_MB,
} from "@/lib/documents/upload-limits";

type Doc = {
  id: string;
  title: string;
  mimeType: string;
  size: number;
  status: string;
  summary: string | null;
  createdAt: string;
  group: string | null;
  suggestedGroup?: string;
  canOpenOriginal?: boolean;
  _count?: { chunks: number };
};

export default function DocumentsPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [, setError] = useState<string | null>(null);
  const [savedDocumentIds, setSavedDocumentIds] = useState<Set<string>>(new Set());

  async function loadDocs() {
    const res = await fetch("/api/documents");
    if (res.ok) setDocs((await res.json()).documents);
  }

  async function loadSavedDocumentInterests() {
    const res = await fetch("/api/interests", { cache: "no-store" });
    if (!res.ok) return;
    const interests = (await res.json()).interests ?? [];
    setSavedDocumentIds(
      new Set(
        interests
          .filter((interest: { sourceType: string; sourceId: string }) => interest.sourceType === "document")
          .map((interest: { sourceId: string }) => interest.sourceId),
      ),
    );
  }

  useEffect(() => {
    loadDocs();
    loadSavedDocumentInterests();
  }, []);

  async function upload(file: File) {
    if (isFileTooLarge(file)) {
      console.warn("[documents] Upload skipped:", formatUploadLimitMessage());
      return;
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      console.warn("[documents] Upload failed:", await res.json().catch(() => null));
      return;
    }
    await loadDocs();
  }

  async function updateGroup(id: string, group: string) {
    setDocs((items) => items.map((doc) => (doc.id === id ? { ...doc, group: group || null } : doc)));
    const res = await fetch(`/api/documents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group: group || null }),
    });
    if (!res.ok) {
      console.warn("[documents] Could not update group:", await res.json().catch(() => null));
      await loadDocs();
    }
  }

  async function deleteDocument(id: string) {
    const doc = docs.find((item) => item.id === id);
    if (!window.confirm(`Delete "${doc?.title ?? "this document"}"? This removes it from RAG too.`)) return;
    setDocs((items) => items.filter((item) => item.id !== id));
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (!res.ok) {
      console.warn("[documents] Could not delete document:", await res.json().catch(() => null));
      await loadDocs();
    }
  }

  async function toggleDocumentInterest(doc: Doc) {
    const isSaved = savedDocumentIds.has(doc.id);
    setSavedDocumentIds((ids) => {
      const next = new Set(ids);
      if (isSaved) next.delete(doc.id);
      else next.add(doc.id);
      return next;
    });

    if (isSaved) {
      const res = await fetch(`/api/interests?sourceType=document&sourceId=${encodeURIComponent(doc.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setSavedDocumentIds((ids) => new Set(ids).add(doc.id));
        console.warn("[documents] Could not remove document interest:", await res.json().catch(() => null));
      }
      return;
    }

    const res = await fetch("/api/interests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType: "document",
        sourceId: doc.id,
        title: doc.title,
        excerpt: doc.summary ?? `${doc.title} (${doc._count?.chunks ?? 0} indexed chunks)`,
        tags: [doc.group ?? doc.suggestedGroup ?? "document"],
      }),
    });
    if (!res.ok) {
      setSavedDocumentIds((ids) => {
        const next = new Set(ids);
        next.delete(doc.id);
        return next;
      });
      console.warn("[documents] Could not save document interest:", await res.json().catch(() => null));
    }
  }

  const filtered = useMemo(
    () => docs.filter((d) => d.title.toLowerCase().includes(q.toLowerCase())),
    [docs, q],
  );

  const groups = useMemo(() => {
    const values = new Set([
      "General",
      "Finance",
      "Healthcare",
      "Human Resources",
      "Research",
      "Education",
      "Legal",
      "Product",
      "Technical",
      "Marketing",
      "Operations",
      "Personal",
    ]);
    for (const doc of docs) {
      if (doc.group) values.add(doc.group);
      if (doc.suggestedGroup) values.add(doc.suggestedGroup);
    }
    return [...values].sort();
  }, [docs]);

  return (
    <div className="space-y-10">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Knowledge workspace</p>
            <h1 className="mt-2 h-display text-4xl md:text-5xl font-normal">
              Your <span className="text-gradient italic">working memory.</span>
            </h1>
            <p className="mt-3 text-foreground/65 max-w-xl leading-relaxed">
              Upload PDFs, DOCX, CSV/XLSX, notes, or code. Max file size {MAX_UPLOAD_MB} MB (~500 pages of text).
            </p>
          </div>
          <label className="relative inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-aurora bg-[length:220%_220%] px-6 text-[15px] font-medium text-white shadow-[0_14px_40px_-14px_hsl(var(--aurora-violet)/0.55),inset_0_1px_0_0_rgba(255,255,255,0.28)] transition-all duration-500 hover:-translate-y-0.5 hover:bg-[position:100%_0]">
            <input
              type="file"
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
                e.currentTarget.value = "";
              }}
            />
            {busy ? <Loader className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? "Indexing…" : "Upload document"}
          </label>
        </div>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="relative max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/50 z-10" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search documents…"
            className="h-11 w-full rounded-2xl border border-border/70 bg-surface/55 backdrop-blur-xl pl-11 pr-4 text-sm placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-accent/60 transition-colors"
          />
        </div>
      </Reveal>

      <Reveal>
        <label
          className="group block rounded-3xl border border-dashed border-border-strong/60 bg-surface/40 p-12 text-center cursor-pointer transition-all duration-500 hover:bg-foreground/[0.03] hover:border-accent/40"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) upload(file);
          }}
        >
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-aurora text-white shadow-[0_14px_36px_-10px_hsl(var(--aurora-violet)/0.6)] transition-transform group-hover:-translate-y-1">
            {busy ? <Loader className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
          </div>
          <p className="mt-5 text-[15px]">Drop a file here, or click to choose one</p>
          <p className="mt-1.5 text-xs text-foreground/55">
            Max {MAX_UPLOAD_MB} MB per file · large PDFs may be rejected after text extraction (~500 pages)
          </p>
          <input type="file" className="hidden" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
      </Reveal>

      <RevealStagger className="grid gap-3" stagger={0.04}>
        {filtered.map((d) => (
          <StaggerItem key={d.id}>
            <div className="group rounded-2xl glass p-5 transition-all duration-500 ease-out-expo hover:-translate-y-0.5 hover:shadow-deep">
              <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-foreground/[0.05] ring-1 ring-foreground/[0.08]">
                <FileText className="h-4 w-4 text-sky-300" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="truncate text-[15px] font-medium">{d.title}</div>
                <div className="text-xs text-foreground/55 mt-1 flex flex-wrap items-center gap-2.5">
                  <span>{formatBytes(d.size)}</span>
                  <span className="text-foreground/30">·</span>
                  <span>{d._count?.chunks ?? 0} chunks</span>
                  <span className="text-foreground/30">·</span>
                  <span
                    className={
                      d.status === "READY"
                        ? "text-emerald-400 inline-flex items-center gap-1"
                        : d.status === "ERROR"
                        ? "text-red-300 inline-flex items-center gap-1"
                        : "text-amber-300 inline-flex items-center gap-1"
                    }
                  >
                    {d.status === "READY" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    {d.status.toLowerCase()}
                  </span>
                </div>
                {d.summary && (
                  <p className="mt-3 line-clamp-2 text-[13px] text-foreground/60 leading-relaxed">{d.summary}</p>
                )}
              </div>
              <div className="hidden shrink-0 items-center gap-2 sm:flex">
                {d.canOpenOriginal ? (
                  <a
                    href={`/api/documents/${d.id}/file`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-surface/50 px-3 py-1.5 text-xs text-foreground/65 transition hover:border-accent/50 hover:text-foreground"
                  >
                    Open file <ArrowRight className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-200">
                    Re-upload to open file
                  </span>
                )}
              </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-foreground/55">
                  <Folder className="h-3.5 w-3.5" /> Group
                </span>
                <select
                  value={d.group ?? ""}
                  onChange={(event) => updateGroup(d.id, event.target.value)}
                  className="h-8 rounded-full border border-border/70 bg-surface/70 px-3 text-xs text-foreground outline-none focus:border-accent/60"
                >
                  <option value="">Ungrouped</option>
                  {groups.map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
                {d.suggestedGroup && d.suggestedGroup !== d.group && (
                  <button
                    type="button"
                    onClick={() => updateGroup(d.id, d.suggestedGroup ?? "")}
                    className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs text-foreground/70 transition hover:border-accent/60 hover:text-foreground"
                  >
                    AI suggests: {d.suggestedGroup}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleDocumentInterest(d)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                    savedDocumentIds.has(d.id)
                      ? "border-amber-300/40 bg-amber-300/15 text-amber-200"
                      : "border-border/70 bg-surface/50 text-foreground/60 hover:border-amber-300/40 hover:text-amber-100"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" /> {savedDocumentIds.has(d.id) ? "Remove interest" : "Save interest"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteDocument(d.id)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-400/10 px-3 py-1.5 text-xs text-red-200 transition hover:border-red-400/50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          </StaggerItem>
        ))}
      </RevealStagger>

      {!filtered.length && (
        <p className="text-sm text-foreground/55">No documents yet. Upload one to start the real RAG pipeline.</p>
      )}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
