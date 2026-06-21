import { NextResponse } from "next/server";
import { File as NodeFile } from "node:buffer";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseUploadedFile } from "@/lib/document-parser";
import { ingestDocument, ingestDocumentFromPath, validateExtractedTextLength } from "@/lib/ai/rag";
import { syncDocumentInGraph } from "@/lib/ai/knowledge-graph";
import { findDuplicateDocuments, hashFileContent } from "@/lib/documents/find-duplicates";
import { removeDocument } from "@/lib/documents/remove-document";
import { safeFileName, UPLOAD_ROOT } from "@/lib/documents/storage";
import {
  formatUploadLimitMessage,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
} from "@/lib/documents/upload-limits";

const RAG_RUNTIME = process.env.RAG_RUNTIME || "typescript";
const PYTHON_RAG_URL = process.env.PYTHON_RAG_URL;
console.log("RAG_RUNTIME:", process.env.RAG_RUNTIME);
console.log("PYTHON_RAG_URL:", process.env.PYTHON_RAG_URL);
import { suggestDocumentGroup } from "@/lib/documents/group-keywords";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const documents = await prisma.document.findMany({
    where: { userId: user.id },
    include: { _count: { select: { chunks: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    documents: documents.map((document) => ({
      ...document,
      canOpenOriginal: document.sourcePath.startsWith("storage://uploads/"),
      suggestedGroup: suggestDocumentGroup(document.title, document.summary),
    })),
  });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const uploaded = form.get("file");
  if (!(uploaded instanceof NodeFile)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  const file = uploaded as unknown as File;

  const maxMb = MAX_UPLOAD_MB;
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: formatUploadLimitMessage() }, { status: 413 });
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const contentHash = hashFileContent(fileBuffer);
  const duplicates = await findDuplicateDocuments({
    userId: user.id,
    fileName: file.name,
    contentHash,
  });

  for (const duplicate of duplicates) {
    await removeDocument({
      documentId: duplicate.id,
      userId: user.id,
      sourcePath: duplicate.sourcePath,
      rebuildIndex: false,
    });
  }

  const doc = await prisma.document.create({
    data: {
      userId: user.id,
      title: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      contentHash,
      sourcePath: `pending://${file.name}`,
      group: suggestDocumentGroup(file.name),
      status: "PROCESSING",
    },
  });

  try {
    const userDir = path.join(UPLOAD_ROOT, user.id);
    const storedName = `${doc.id}-${safeFileName(file.name)}`;
    const storedPath = path.join(userDir, storedName);
    await mkdir(userDir, { recursive: true });
    await writeFile(storedPath, fileBuffer);
    await prisma.document.update({
      where: { id: doc.id },
      data: { sourcePath: `storage://uploads/${user.id}/${storedName}` },
    });

    let result: { chunks: number };
    if (RAG_RUNTIME === "python") {
      try {
        result = await ingestDocumentFromPath({
          userId: user.id,
          documentId: doc.id,
          path: storedPath,
          mimeType: file.type || "application/octet-stream",
        });
      } catch (pythonError) {
        console.warn("Python path ingestion failed, using TypeScript fallback.", pythonError);
        const text = await parseUploadedFile(file);
        const textLimitError = validateExtractedTextLength(text);
        if (textLimitError) throw new Error(textLimitError);
        if (!text.trim()) throw pythonError;
        result = await ingestDocument({ userId: user.id, documentId: doc.id, text });
      }
    } else {
      const text = await parseUploadedFile(file);
      const textLimitError = validateExtractedTextLength(text);
      if (textLimitError) throw new Error(textLimitError);
      if (!text.trim()) throw new Error("Could not extract text from this file.");
      result = await ingestDocument({ userId: user.id, documentId: doc.id, text });
    }

    await syncDocumentInGraph(doc.id, user.id).catch((graphError) => {
      console.warn("Knowledge graph sync failed.", graphError);
    });

    return NextResponse.json({
      documentId: doc.id,
      chunks: result.chunks,
      replacedDuplicates: duplicates.length,
    });
  } catch (error: any) {
    const message =
      error?.message ||
      (typeof error === "string" ? error : null) ||
      "Ingestion failed";
    await prisma.document.update({
      where: { id: doc.id },
      data: { status: "ERROR", summary: message },
    });
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

//Adding the Delete function

export async function DELETE(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const documentId = searchParams.get("id");
  if (!documentId) return NextResponse.json({ error: "Missing document id" }, { status: 400 });

  const document = await prisma.document.findFirst({
    where: { id: documentId, userId: user.id },
    select: { sourcePath: true },
  });
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  await removeDocument({
    documentId,
    userId: user.id,
    sourcePath: document.sourcePath,
  });

  return NextResponse.json({ deleted: documentId });
}
