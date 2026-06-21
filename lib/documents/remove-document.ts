import { rm } from "node:fs/promises";
import { prisma } from "@/lib/prisma";
import { removeDocumentFromGraph } from "@/lib/ai/knowledge-graph";
import { resolveStoredPath } from "@/lib/documents/storage";

/**
 * Full document removal: Prisma DB, uploaded file, FAISS (via Python rebuild),
 * and Knowledge Graph (SQLite KnowledgeNode / KnowledgeEdge — not Neo4j).
 */

const RAG_RUNTIME = process.env.RAG_RUNTIME || "typescript";
const PYTHON_RAG_URL = process.env.PYTHON_RAG_URL || "http://127.0.0.1:8001";

export async function rebuildPythonIndex() {
  if (RAG_RUNTIME !== "python") return;
  try {
    const res = await fetch(`${PYTHON_RAG_URL}/index/rebuild`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      console.warn("Python RAG index rebuild failed:", await res.text());
    }
  } catch (err) {
    console.warn("Python RAG index rebuild failed:", err);
  }
}

export async function removeDocument(args: {
  documentId: string;
  userId: string;
  sourcePath?: string;
  rebuildIndex?: boolean;
}) {
  const { documentId, userId, rebuildIndex = true } = args;

  const graphCleanup = await removeDocumentFromGraph(documentId, userId);
  if (graphCleanup.removedDocumentNodes > 0) {
    console.info(
      `[remove-document] graph cleanup documentId=${documentId} nodes=${graphCleanup.removedDocumentNodes} edges=${graphCleanup.removedEdges} orphanConcepts=${graphCleanup.removedOrphanConcepts}`,
    );
  }

  await prisma.savedInterest.deleteMany({
    where: { userId, sourceType: "document", sourceId: documentId },
  });

  const document =
    args.sourcePath != null
      ? { sourcePath: args.sourcePath }
      : await prisma.document.findFirst({
          where: { id: documentId, userId },
          select: { sourcePath: true },
        });

  await prisma.document.deleteMany({ where: { id: documentId, userId } });

  const storedPath = document ? resolveStoredPath(document.sourcePath) : null;
  if (storedPath) {
    await rm(storedPath, { force: true }).catch(() => null);
  }

  if (rebuildIndex) {
    await rebuildPythonIndex();
  }
}
