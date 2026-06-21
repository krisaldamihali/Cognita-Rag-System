import { prisma } from "@/lib/prisma";
import { safeJson } from "@/lib/ai/rag";

export type GraphConcept = { label: string; weight: number };

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = (() => {
  const model = process.env.LLM_MODEL || "gemini-2.5-flash-lite";
  return model.startsWith("models/") ? model : `models/${model}`;
})();

const STOP_WORDS = new Set(
  "the and for with that this from have into your you are was were about their there which would could should".split(" "),
);

function normalizeLabel(label: string) {
  return label
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function sampleChunks(chunks: { ordinal: number; content: string }[], maxChunks = 8, maxChars = 12000) {
  if (!chunks.length) return "";
  const step = Math.max(1, Math.floor(chunks.length / maxChunks));
  const picked: string[] = [];
  let total = 0;
  for (let i = 0; i < chunks.length && picked.length < maxChunks; i += step) {
    const content = chunks[i].content.trim();
    if (!content) continue;
    const slice = content.slice(0, Math.min(1800, maxChars - total));
    picked.push(slice);
    total += slice.length;
    if (total >= maxChars) break;
  }
  return picked.join("\n\n---\n\n");
}

function extractJsonObject(text: string) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function heuristicConcepts(text: string, title = ""): GraphConcept[] {
  const combined = `${title} ${text}`.toLowerCase();
  const counts = new Map<string, number>();

  const financePhrases = [
    "net sales",
    "net income",
    "operating income",
    "gross margin",
    "total assets",
    "total liabilities",
    "shareholders equity",
    "cash flow",
    "earnings per share",
    "cost of sales",
    "operating expenses",
    "current assets",
    "current liabilities",
    "products revenue",
    "services revenue",
    "financial statements",
    "consolidated financial",
  ];
  for (const phrase of financePhrases) {
    const hits = combined.match(new RegExp(phrase.replace(/\s+/g, "\\s+"), "g"))?.length ?? 0;
    if (hits) counts.set(phrase, hits * 3);
  }

  for (const match of combined.matchAll(/\b([a-z]{4,}(?:\s+[a-z]{3,}){0,2})\b/g)) {
    const phrase = match[1].trim();
    const words = phrase.split(/\s+/);
    if (words.some((word) => STOP_WORDS.has(word))) continue;
    if (phrase.length < 4) continue;
    counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
  }

  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  const max = top[0]?.[1] ?? 1;
  return top.map(([label, count]) => ({
    label: normalizeLabel(label),
    weight: Math.max(0.35, Math.min(1, count / max)),
  }));
}

async function callGeminiConcepts(prompt: string): Promise<GraphConcept[] | null> {
  if (!GEMINI_API_KEY) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 800, responseMimeType: "application/json" },
        }),
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    const json = extractJsonObject(text);
    const raw = Array.isArray(json?.concepts) ? json.concepts : [];
    const concepts = raw
      .map((item: { label?: string; weight?: number }) => ({
        label: normalizeLabel(String(item.label ?? "")),
        weight: Math.max(0.35, Math.min(1, Number(item.weight) || 0.6)),
      }))
      .filter((item) => item.label.length > 2);
    if (!concepts.length) return null;
    const deduped = new Map<string, GraphConcept>();
    for (const concept of concepts) {
      const key = concept.label.toLowerCase();
      const existing = deduped.get(key);
      if (!existing || concept.weight > existing.weight) deduped.set(key, concept);
    }
    return [...deduped.values()].slice(0, 12);
  } catch {
    return null;
  }
}

export async function extractConceptsFromDocument(args: {
  title: string;
  summary?: string | null;
  chunks: { ordinal: number; content: string }[];
}): Promise<GraphConcept[]> {
  const corpus = [args.summary ?? "", sampleChunks(args.chunks)].filter(Boolean).join("\n\n").trim();
  if (!corpus) return [];

  try {
    const prompt = `Extract 6-10 concise topic/concept labels from this document material.
Return strict JSON only: {"concepts":[{"label":"...","weight":0.0-1.0}]}
Rules:
- Labels are 2-4 words, title case, domain-specific (e.g. "Revenue Recognition", "Electric Vehicles").
- Weights reflect prominence (0.35-1.0).
- No duplicates. No generic words like "Document" or "Information".

Document title: ${args.title}

TEXT:
${corpus.slice(0, 12000)}`;

    const geminiConcepts = await callGeminiConcepts(prompt);
    if (geminiConcepts?.length) return geminiConcepts;
  } catch (error) {
    console.warn("Gemini concept extraction failed, using heuristic fallback.", error);
  }

  return heuristicConcepts(corpus, args.title);
}

async function clearUserGraph(userId: string) {
  const nodes = await prisma.knowledgeNode.findMany({ where: { userId }, select: { id: true } });
  const nodeIds = nodes.map((node) => node.id);
  if (!nodeIds.length) return;
  await prisma.knowledgeEdge.deleteMany({
    where: { OR: [{ fromId: { in: nodeIds } }, { toId: { in: nodeIds } }] },
  });
  await prisma.knowledgeNode.deleteMany({ where: { userId } });
}

async function upsertNode(args: {
  userId: string;
  label: string;
  kind: string;
  weight: number;
  metadata: Record<string, unknown>;
}) {
  const existing = await prisma.knowledgeNode.findFirst({
    where: { userId: args.userId, label: args.label, kind: args.kind },
  });
  if (existing) {
    return prisma.knowledgeNode.update({
      where: { id: existing.id },
      data: {
        weight: Math.max(existing.weight, args.weight),
        metadata: JSON.stringify({ ...safeJson(existing.metadata, {}), ...args.metadata }),
      },
    });
  }
  return prisma.knowledgeNode.create({
    data: {
      userId: args.userId,
      label: args.label,
      kind: args.kind,
      weight: args.weight,
      metadata: JSON.stringify(args.metadata),
    },
  });
}

async function upsertEdge(fromId: string, toId: string, relation: string, strength: number) {
  if (fromId === toId) return;
  const ordered = fromId < toId ? { fromId, toId } : { fromId: toId, toId: fromId };
  await prisma.knowledgeEdge.upsert({
    where: { fromId_toId_relation: { fromId: ordered.fromId, toId: ordered.toId, relation } },
    create: { fromId: ordered.fromId, toId: ordered.toId, relation, strength },
    update: { strength: Math.max(strength, 0.15) },
  });
}

export async function removeDocumentFromGraph(
  documentId: string,
  userId: string,
): Promise<{ removedDocumentNodes: number; removedEdges: number; removedOrphanConcepts: number }> {
  const docNodes = await prisma.knowledgeNode.findMany({
    where: { userId, kind: "document" },
    select: { id: true, metadata: true },
  });
  const staleDocNodeIds = docNodes
    .filter((node) => safeJson<{ documentId?: string }>(node.metadata, {}).documentId === documentId)
    .map((node) => node.id);

  if (!staleDocNodeIds.length) {
    return { removedDocumentNodes: 0, removedEdges: 0, removedOrphanConcepts: 0 };
  }

  const edgeResult = await prisma.knowledgeEdge.deleteMany({
    where: { OR: [{ fromId: { in: staleDocNodeIds } }, { toId: { in: staleDocNodeIds } }] },
  });
  const nodeResult = await prisma.knowledgeNode.deleteMany({ where: { id: { in: staleDocNodeIds } } });

  const conceptNodes = await prisma.knowledgeNode.findMany({
    where: { userId, kind: "concept" },
    select: {
      id: true,
      fromEdges: { select: { id: true } },
      toEdges: { select: { id: true } },
    },
  });
  const orphanConceptIds = conceptNodes
    .filter((node) => node.fromEdges.length === 0 && node.toEdges.length === 0)
    .map((node) => node.id);

  let removedOrphanConcepts = 0;
  if (orphanConceptIds.length) {
    removedOrphanConcepts = (
      await prisma.knowledgeNode.deleteMany({ where: { id: { in: orphanConceptIds } } })
    ).count;
  }

  await recomputeCrossLinks(userId);

  return {
    removedDocumentNodes: nodeResult.count,
    removedEdges: edgeResult.count,
    removedOrphanConcepts,
  };
}

async function attachDocumentToGraph(args: {
  userId: string;
  documentId: string;
  title: string;
  group: string | null;
  chunkCount: number;
  concepts: GraphConcept[];
}) {
  const docNode = await upsertNode({
    userId: args.userId,
    label: args.title,
    kind: "document",
    weight: Math.max(0.35, Math.min(1, args.chunkCount / 20)),
    metadata: {
      documentId: args.documentId,
      group: args.group ?? "General",
      chunkCount: args.chunkCount,
      concepts: args.concepts,
    },
  });

  for (const concept of args.concepts) {
    const conceptNode = await upsertNode({
      userId: args.userId,
      label: concept.label,
      kind: "concept",
      weight: concept.weight,
      metadata: { source: "chunk-extraction" },
    });
    await upsertEdge(docNode.id, conceptNode.id, "related", concept.weight);
  }

  return docNode.id;
}

async function loadDocumentConceptMap(userId: string) {
  const docNodes = await prisma.knowledgeNode.findMany({
    where: { userId, kind: "document" },
    select: { id: true, metadata: true },
  });
  const map = new Map<string, { nodeId: string; concepts: GraphConcept[] }>();
  for (const node of docNodes) {
    const meta = safeJson<{ documentId?: string; concepts?: GraphConcept[] }>(node.metadata, {});
    if (!meta.documentId || !meta.concepts?.length) continue;
    map.set(meta.documentId, { nodeId: node.id, concepts: meta.concepts });
  }
  return map;
}

function sharedConceptCount(a: GraphConcept[], b: GraphConcept[]) {
  const setA = new Set(a.map((c) => c.label.toLowerCase()));
  let shared = 0;
  for (const concept of b) {
    if (setA.has(concept.label.toLowerCase())) shared += 1;
  }
  return shared;
}

async function recomputeCrossLinks(userId: string) {
  const docMap = await loadDocumentConceptMap(userId);
  const entries = [...docMap.entries()];

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [docA, dataA] = entries[i];
      const [docB, dataB] = entries[j];
      const shared = sharedConceptCount(dataA.concepts, dataB.concepts);
      if (shared < 1) continue;
      const union = new Set([
        ...dataA.concepts.map((c) => c.label.toLowerCase()),
        ...dataB.concepts.map((c) => c.label.toLowerCase()),
      ]).size;
      await upsertEdge(dataA.nodeId, dataB.nodeId, "related", Math.min(1, shared / Math.max(union, 1) + shared * 0.12));
    }
  }

  const conceptNodes = await prisma.knowledgeNode.findMany({
    where: { userId, kind: "concept" },
    select: { id: true, label: true },
  });
  const conceptIdByLabel = new Map(conceptNodes.map((node) => [node.label.toLowerCase(), node.id]));
  const pairCounts = new Map<string, number>();
  const conceptDocCounts = new Map<string, number>();

  for (const { concepts } of docMap.values()) {
    const seen = new Set<string>();
    for (const concept of concepts) {
      const key = concept.label.toLowerCase();
      seen.add(key);
      conceptDocCounts.set(key, (conceptDocCounts.get(key) ?? 0) + 1);
    }
    const labels = [...seen];
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const pairKey = [labels[i], labels[j]].sort().join("::");
        pairCounts.set(pairKey, (pairCounts.get(pairKey) ?? 0) + 1);
      }
    }
  }

  for (const [pairKey, count] of pairCounts) {
    if (count < 2) continue;
    const [aKey, bKey] = pairKey.split("::");
    const fromId = conceptIdByLabel.get(aKey);
    const toId = conceptIdByLabel.get(bKey);
    if (!fromId || !toId) continue;
    const docCount = conceptDocCounts.get(aKey) ?? 1;
    await upsertEdge(fromId, toId, "extends", Math.min(1, count / docCount + 0.25));
  }
}

export async function graphNeedsRebuild(userId: string) {
  const [readyCount, edgeCount, docNodeCount, staleConceptCount] = await Promise.all([
    prisma.document.count({ where: { userId, status: "READY" } }),
    prisma.knowledgeEdge.count({ where: { from: { userId } } }),
    prisma.knowledgeNode.count({ where: { userId, kind: "document" } }),
    prisma.knowledgeNode.count({
      where: { userId, kind: "concept", metadata: { contains: "cognitive-profile" } },
    }),
  ]);

  if (readyCount === 0) return false;
  if (edgeCount === 0 || docNodeCount === 0) return true;
  if (staleConceptCount > 0) return true;
  return false;
}

export async function rebuildUserKnowledgeGraph(userId: string) {
  const documents = await prisma.document.findMany({
    where: { userId, status: "READY" },
    include: { chunks: { orderBy: { ordinal: "asc" }, select: { ordinal: true, content: true } } },
    orderBy: { createdAt: "asc" },
  });

  const prepared: Array<{
    documentId: string;
    title: string;
    group: string | null;
    chunkCount: number;
    concepts: GraphConcept[];
  }> = [];

  for (const doc of documents) {
    if (!doc.chunks.length) continue;
    const concepts = await extractConceptsFromDocument({
      title: doc.title,
      summary: doc.summary,
      chunks: doc.chunks,
    });
    if (!concepts.length) continue;
    prepared.push({
      documentId: doc.id,
      title: doc.title,
      group: doc.group,
      chunkCount: doc.chunks.length,
      concepts,
    });
  }

  if (!prepared.length) {
    return { nodes: 0, edges: 0, documents: 0 };
  }

  await clearUserGraph(userId);

  for (const item of prepared) {
    await attachDocumentToGraph({ userId, ...item });
  }

  await recomputeCrossLinks(userId);

  const [nodeCount, edgeCount] = await Promise.all([
    prisma.knowledgeNode.count({ where: { userId } }),
    prisma.knowledgeEdge.count({ where: { from: { userId } } }),
  ]);

  return { nodes: nodeCount, edges: edgeCount, documents: prepared.length };
}

export async function syncDocumentInGraph(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, userId, status: "READY" },
    include: { chunks: { orderBy: { ordinal: "asc" }, select: { ordinal: true, content: true } } },
  });
  if (!doc?.chunks.length) return { nodes: 0, edges: 0 };

  await removeDocumentFromGraph(documentId, userId);

  const concepts = await extractConceptsFromDocument({
    title: doc.title,
    summary: doc.summary,
    chunks: doc.chunks,
  });
  if (!concepts.length) return { nodes: 0, edges: 0 };

  await attachDocumentToGraph({
    userId,
    documentId: doc.id,
    title: doc.title,
    group: doc.group,
    chunkCount: doc.chunks.length,
    concepts,
  });

  await recomputeCrossLinks(userId);

  return { nodes: concepts.length + 1, edges: concepts.length };
}

export function buildTopicClusters(args: {
  nodes: { id: string; label: string; kind: string; weight: number }[];
  edges: { fromId: string; toId: string; strength: number }[];
}) {
  const nodeById = new Map(args.nodes.map((node) => [node.id, node]));
  const concepts = args.nodes.filter((node) => node.kind === "concept").sort((a, b) => b.weight - a.weight);
  const docByConcept = new Map<string, string[]>();

  for (const edge of args.edges) {
    const from = nodeById.get(edge.fromId);
    const to = nodeById.get(edge.toId);
    if (!from || !to) continue;
    if (from.kind === "document" && to.kind === "concept") {
      docByConcept.set(to.id, [...(docByConcept.get(to.id) ?? []), from.label]);
    } else if (to.kind === "document" && from.kind === "concept") {
      docByConcept.set(from.id, [...(docByConcept.get(from.id) ?? []), to.label]);
    }
  }

  return concepts.slice(0, 8).map((concept) => ({
    label: concept.label,
    weight: Math.round(concept.weight * 100),
    documents: docByConcept.get(concept.id) ?? [],
  }));
}
