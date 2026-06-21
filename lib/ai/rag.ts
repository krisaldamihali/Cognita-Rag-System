import { prisma } from "@/lib/prisma";
import {
  formatExtractedTextLimitMessage,
  formatUploadLimitMessage,
  MAX_EXTRACTED_CHARS,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
} from "@/lib/documents/upload-limits";

const EMBEDDING_DIMENSION = Number(process.env.LOCAL_EMBEDDING_DIM || 768);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_LLM_MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001";
const EMBEDDING_PROVIDER = process.env.EMBEDDING_PROVIDER || "local";
const GEMINI_EMBEDDING_MODEL = normalizeGeminiModel(process.env.EMBEDDING_MODEL || "gemini-embedding-001");
const GEMINI_LLM_MODEL = process.env.LLM_MODEL || "gemini-1.5-flash";
// Only keep models that are actually Gemini models — Claude model names must not reach the Gemini API.
const GEMINI_LLM_FALLBACK_CHAIN = (process.env.LLM_FALLBACK_CHAIN || GEMINI_LLM_MODEL)
  .split(",")
  .map((model) => normalizeGeminiModel(model.trim()))
  .filter((model) => model && model.toLowerCase().includes("gemini"));
const RAG_RUNTIME = process.env.RAG_RUNTIME || "typescript";
const PYTHON_RAG_URL = process.env.PYTHON_RAG_URL || "http://127.0.0.1:8001";

export type ChunkRecord = {
  id: string;
  documentId: string;
  ordinal: number;
  content: string;
  tokens: number;
  embedding?: number[];
  metadata?: Record<string, unknown>;
};

export type RetrievalHit = {
  chunk: ChunkRecord & { documentTitle?: string };
  score: number;
};

export function chunkText(input: string, opts?: { size?: number; overlap?: number }): string[] {
  const size = opts?.size ?? Number(process.env.CHUNK_SIZE || 1800);
  const overlap = opts?.overlap ?? Number(process.env.CHUNK_OVERLAP || 250);
  const clean = input.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    const targetEnd = Math.min(start + size, clean.length);
    let end = targetEnd;
    const window = clean.slice(start, targetEnd);
    const paragraphBreak = window.lastIndexOf("\n\n");
    const sentenceBreak = Math.max(window.lastIndexOf(". "), window.lastIndexOf("? "), window.lastIndexOf("! "));
    if (targetEnd < clean.length && paragraphBreak > size * 0.45) end = start + paragraphBreak;
    else if (targetEnd < clean.length && sentenceBreak > size * 0.45) end = start + sentenceBreak + 1;

    const chunk = clean.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  if (GEMINI_API_KEY && EMBEDDING_PROVIDER === "gemini") {
    try {
      return await Promise.all(texts.map((text) => geminiEmbed(text)));
    } catch (error) {
      console.warn("Gemini embeddings failed, using local hash embeddings.", error);
    }
  }
  return texts.map(hashEmbedding);
}

async function geminiEmbed(text: string): Promise<number[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${GEMINI_EMBEDDING_MODEL}:embedContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: GEMINI_EMBEDDING_MODEL,
        content: { parts: [{ text: text.slice(0, 9000) }] },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini embedding failed: ${await res.text()}`);
  const data = await res.json();
  return normalizeVector(data.embedding?.values ?? []);
}

function hashEmbedding(text: string): number[] {
  const vector = new Array(EMBEDDING_DIMENSION).fill(0);
  const tokens = text.toLowerCase().match(/[a-z0-9_]+|[\u00c0-\u024f]+/g) ?? [];
  for (const token of tokens) {
    let hash = 2166136261;
    for (let i = 0; i < token.length; i++) {
      hash ^= token.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % EMBEDDING_DIMENSION;
    vector[idx] += 1 + Math.min(token.length, 12) / 12;
  }
  return normalizeVector(vector);
}

function normalizeVector(vector: number[]) {
  const norm = Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0)) || 1;
  return vector.map((x) => x / norm);
}

function cosine(a: number[], b: number[]) {
  const n = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += a[i] * b[i];
  return sum;
}

export async function ingestDocument(args: {
  documentId: string;
  text: string;
  userId: string;
}): Promise<{ chunks: number }> {
  if (RAG_RUNTIME === "python") {
    try {
      return await callPythonRag<{ chunks: number }>("/ingest/text", {
        documentId: args.documentId,
        userId: args.userId,
        text: args.text,
      });
    } catch (error) {
      console.warn("Python RAG ingestion failed, using TypeScript fallback.", error);
    }
  }

  const chunks = chunkText(args.text);
  const embeddings = await embedTexts(chunks);

  await prisma.chunk.deleteMany({ where: { documentId: args.documentId } });
  if (chunks.length) {
    await prisma.chunk.createMany({
      data: chunks.map((content, ordinal) => ({
        documentId: args.documentId,
        ordinal,
        content,
        tokens: Math.ceil(content.length / 4),
        embedding: JSON.stringify(embeddings[ordinal]),
        metadata: JSON.stringify({ userId: args.userId }),
      })),
    });
  }

  await prisma.document.update({
    where: { id: args.documentId },
    data: { status: "READY", summary: summarizeText(args.text) },
  });

  return { chunks: chunks.length };
}

export async function ingestDocumentFromPath(args: {
  documentId: string;
  userId: string;
  path: string;
  mimeType?: string;
}): Promise<{ chunks: number }> {
  if (RAG_RUNTIME !== "python") {
    throw new Error("Path-based ingestion is only available when RAG_RUNTIME=python.");
  }

  return callPythonRag<{ chunks: number }>("/ingest/path", {
    documentId: args.documentId,
    userId: args.userId,
    path: args.path,
    mimeType: args.mimeType ?? "",
  });
}

export async function retrieve(args: { userId: string; query: string; k?: number }): Promise<RetrievalHit[]> {
  const [queryEmbedding] = await embedTexts([args.query]);
  const chunks = await prisma.chunk.findMany({
    where: { document: { userId: args.userId, status: "READY" } },
    include: { document: true },
    take: 1500,
    orderBy: { ordinal: "asc" },
  });

  return chunks
    .map((chunk) => {
      const embedding = safeJson<number[]>(chunk.embedding, []);
      return {
        score: cosine(queryEmbedding, embedding),
        chunk: {
          id: chunk.id,
          documentId: chunk.documentId,
          documentTitle: chunk.document.title,
          ordinal: chunk.ordinal,
          content: chunk.content,
          tokens: chunk.tokens,
          embedding,
          metadata: safeJson<Record<string, unknown>>(chunk.metadata, {}),
        },
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, args.k ?? Number(process.env.TOP_K || 8));
}

export async function answerWithRag(args: {
  userId: string;
  question: string;
  conversationId?: string | null;
  imageContext?: string | null;
  signal?: AbortSignal;
}) {
  if (args.signal?.aborted) {
    throw new DOMException("The request was aborted.", "AbortError");
  }

  if (RAG_RUNTIME === "python") {
    const result = await callPythonRag<{
      answer: string;
      citations: Array<{
        index: number;
        chunkId: string;
        documentId: string;
        title: string;
        score: number;
        excerpt: string;
      }>;
      model?: string;
      llm_status?: string | null;
    }>(
      "/query",
      {
        userId: args.userId,
        question: args.question,
        conversationId: args.conversationId ?? null,
        k: Number(process.env.TOP_K || 8),
        ...(args.imageContext?.trim() ? { imageContext: args.imageContext.trim() } : {}),
      },
      args.signal,
    );
    return result;
  }

  // TypeScript fallback (no memory in fallback path — Python handles it)
  const hits = await retrieve({ userId: args.userId, query: args.question });
  const context = hits
    .map((hit, index) => `[${index + 1}] ${hit.chunk.documentTitle} / chunk ${hit.chunk.ordinal + 1}\n${hit.chunk.content}`)
    .join("\n\n");

  const system = [
    "You are MIRROR AI, a dual-pipeline cognitive knowledge assistant.",
    "Answer using the user's retrieved knowledge base first.",
    "If the context is weak, say what is missing and provide a cautious answer.",
    "Cite sources inline as [1], [2] when using context.",
    "Be concise, analytical, and useful.",
  ].join("\n");

  const prompt = `${system}\n\nCONTEXT:\n${context || "No documents found."}\n\nUSER QUESTION:\n${args.question}`;
  const answer = await generateText(prompt);

  return {
    answer,
    citations: hits.map((hit, index) => ({
      index: index + 1,
      chunkId: hit.chunk.id,
      documentId: hit.chunk.documentId,
      title: hit.chunk.documentTitle ?? "Document",
      score: hit.score,
      excerpt: hit.chunk.content.slice(0, 260),
    })),
    llm_status: null as string | null,
  };
}

export async function generateText(prompt: string): Promise<string> {
  // Anthropic (Claude) — preferred when ANTHROPIC_API_KEY is set.
  if (ANTHROPIC_API_KEY) {
    try {
      return await anthropicGenerateText(prompt);
    } catch (error) {
      console.warn("Anthropic generation failed, trying Gemini fallback.", error);
    }
  }

  // Gemini — only when the fallback chain contains actual Gemini model names.
  if (GEMINI_API_KEY && GEMINI_LLM_FALLBACK_CHAIN.length) {
    for (const model of GEMINI_LLM_FALLBACK_CHAIN) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.35, topP: 0.9, maxOutputTokens: 1400 },
            }),
          },
        );
        if (!res.ok) throw new Error(`Gemini generation failed for ${model}: ${await res.text()}`);
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
        if (text?.trim()) return text.trim();
      } catch (error) {
        console.warn("Gemini generation attempt failed.", error);
      }
    }
  }

  const contextMatch = prompt.match(/CONTEXT:\n([\s\S]*?)\n\nUSER QUESTION:/);
  const context = contextMatch?.[1]?.trim();
  if (!context || context === "No documents found.") {
    return "I do not have enough indexed knowledge yet. Upload documents first, then ask again.";
  }
  return buildExtractiveSynthesis(prompt, context);
}

function buildExtractiveSynthesis(prompt: string, context: string) {
  const question = prompt.match(/USER QUESTION:\n([\s\S]*)$/)?.[1] ?? "";
  const questionTerms = new Set(
    (question.toLowerCase().match(/[a-z0-9_\u00c0-\u024f]{4,}/g) ?? []).filter(
      (term) => !["what", "which", "where", "when", "with", "from", "that", "this", "your", "about"].includes(term),
    ),
  );

  const sources = [...context.matchAll(/\[(\d+)\]\s+(.+?) \/ chunk \d+\n([\s\S]*?)(?=\n\n\[\d+\]|\s*$)/g)].map((match) => ({
    index: match[1],
    title: match[2],
    text: match[3].replace(/\s+/g, " ").trim(),
  }));

  const sentences = sources.flatMap((source) =>
    source.text
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 60)
      .map((sentence) => ({
        source,
        sentence,
        score: scoreSentence(sentence, questionTerms),
      })),
  );

  const best = sentences.sort((a, b) => b.score - a.score).slice(0, 5);

  if (!best.length) {
    return "Not enough clear context found in indexed documents. Try a more specific question or upload more material.";
  }

  const remappedSources = [...new Map(best.map((item) => [item.source.index, item.source])).values()].map(
    (source, index) => ({ ...source, displayIndex: index + 1 }),
  );
  const sourceIndex = new Map(remappedSources.map((source) => [source.index, source.displayIndex]));
  const sourceList = remappedSources.map((source) => `[${source.displayIndex}] ${source.title}`).join("\n");

  return [
    "From the retrieved context:",
    "",
    ...best.map((item) => `- ${item.sentence} [${sourceIndex.get(item.source.index) ?? item.source.index}]`),
    "",
    "Sources:",
    sourceList,
    "",
    "Note: local synthesis — LLM provider did not respond.",
  ].join("\n");
}

function scoreSentence(sentence: string, terms: Set<string>) {
  const lower = sentence.toLowerCase();
  let score = Math.min(sentence.length / 500, 1);
  for (const term of terms) {
    if (lower.includes(term)) score += 2;
  }
  return score;
}

function normalizeGeminiModel(model: string) {
  const clean = model.trim();
  if (!clean) return "";
  return clean.startsWith("models/") ? clean : `models/${clean}`;
}

async function anthropicGenerateText(prompt: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: ANTHROPIC_LLM_MODEL,
      max_tokens: 1400,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic generation failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const text = (data.content as Array<{ type: string; text?: string }>)
    ?.filter((block) => block.type === "text")
    .map((block) => block.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Anthropic returned an empty response.");
  return text;
}

function summarizeText(text: string) {
  const first = text.replace(/\s+/g, " ").trim().slice(0, 480);
  return first ? `${first}${text.length > 480 ? "..." : ""}` : null;
}

export function safeJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function validateExtractedTextLength(text: string): string | null {
  if (text.length > MAX_EXTRACTED_CHARS) {
    return formatExtractedTextLimitMessage(text.length);
  }
  return null;
}

export { MAX_UPLOAD_MB, MAX_UPLOAD_BYTES, MAX_EXTRACTED_CHARS, formatUploadLimitMessage };

function pythonRagConnectionHint(message: string): string {
  if (!/fetch failed|ECONNREFUSED|ECONNRESET|ENOTFOUND|network/i.test(message)) {
    return message;
  }
  return (
    `${message} — Python RAG may be starting or not running. ` +
    `Run: python python_rag/server.py (expected at ${PYTHON_RAG_URL}). ` +
    `Chat works as soon as Flask shows "Running on"; Specialist Analysis needs "[tumor] Model ready".`
  );
}

async function callPythonRag<T>(path: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${PYTHON_RAG_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(pythonRagConnectionHint(message));
  }
  if (!res.ok) {
    const text = await res.text();
    let message = text || `Python RAG failed with ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { error?: string; detail?: string };
      message = parsed.error || message;
      if (parsed.detail && res.status >= 500) {
        message = `${message} Retrying may help.`;
      }
    } catch {
      // keep raw text
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}
