import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { normalizeDocumentTitle } from "@/lib/documents/storage";

export function hashFileContent(buffer: Buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

export async function findDuplicateDocuments(args: {
  userId: string;
  fileName: string;
  contentHash: string;
}) {
  const normalizedTitle = normalizeDocumentTitle(args.fileName);
  const candidates = await prisma.document.findMany({
    where: { userId: args.userId },
    select: { id: true, title: true, sourcePath: true, contentHash: true },
  });

  return candidates.filter((document) => {
    const sameName = normalizeDocumentTitle(document.title) === normalizedTitle;
    const sameHash = Boolean(document.contentHash && document.contentHash === args.contentHash);
    return sameName || sameHash;
  });
}
