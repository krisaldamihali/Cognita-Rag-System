import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildTopicClusters, graphNeedsRebuild, rebuildUserKnowledgeGraph } from "@/lib/ai/knowledge-graph";
import { safeJson } from "@/lib/ai/rag";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const rebuild = searchParams.get("rebuild") === "1";

  const shouldRebuild = rebuild || (await graphNeedsRebuild(user.id));

  if (shouldRebuild) {
    await rebuildUserKnowledgeGraph(user.id);
  }

  const [nodes, edges, documents, interests] = await Promise.all([
    prisma.knowledgeNode.findMany({
      where: { userId: user.id },
      orderBy: [{ weight: "desc" }],
      take: 120,
    }),
    prisma.knowledgeEdge.findMany({
      where: { from: { userId: user.id } },
      take: 500,
    }),
    prisma.document.findMany({
      where: { userId: user.id },
      include: { _count: { select: { chunks: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.savedInterest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const graphNodes = nodes.map((node) => ({
    id: node.id,
    label: node.label,
    kind: node.kind,
    weight: node.weight,
    source: node.kind === "document"
      ? `${safeJson<{ chunkCount?: number }>(node.metadata, {}).chunkCount ?? 0} chunks`
      : node.kind === "concept"
        ? "extracted topic"
        : "knowledge graph",
    group: safeJson<{ group?: string }>(node.metadata, {}).group,
    documentId: safeJson<{ documentId?: string }>(node.metadata, {}).documentId,
  }));

  const nodeById = new Map(graphNodes.map((node) => [node.id, node]));
  const graphEdges = edges.map((edge) => ({
    id: edge.id,
    fromId: edge.fromId,
    toId: edge.toId,
    relation: edge.relation,
    strength: edge.strength,
    fromLabel: nodeById.get(edge.fromId)?.label ?? "",
    toLabel: nodeById.get(edge.toId)?.label ?? "",
    fromKind: nodeById.get(edge.fromId)?.kind ?? "",
    toKind: nodeById.get(edge.toId)?.kind ?? "",
  }));

  const clusters = buildTopicClusters({ nodes: graphNodes, edges: graphEdges });

  return NextResponse.json({
    nodes: graphNodes,
    edges: graphEdges,
    clusters,
    documentGroups: documents.reduce<
      Record<string, { count: number; chunks: number; documents: { id: string; title: string; chunks: number }[] }>
    >((acc, doc) => {
      const group = doc.group ?? "Ungrouped";
      acc[group] ??= { count: 0, chunks: 0, documents: [] };
      acc[group].count += 1;
      acc[group].chunks += doc._count.chunks;
      acc[group].documents.push({ id: doc.id, title: doc.title, chunks: doc._count.chunks });
      return acc;
    }, {}),
    stats: {
      nodes: graphNodes.length,
      storedNodes: nodes.length,
      documents: documents.length,
      interests: interests.length,
      edges: edges.length,
      concepts: graphNodes.filter((node) => node.kind === "concept").length,
    },
  });
}

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const result = await rebuildUserKnowledgeGraph(user.id);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Graph rebuild failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
