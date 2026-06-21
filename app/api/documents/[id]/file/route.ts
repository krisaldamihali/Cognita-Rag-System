import { NextResponse } from "next/server";
import path from "node:path";
import { readFile, stat } from "node:fs/promises";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const UPLOAD_ROOT = path.join(process.cwd(), "data", "uploads");

function resolveStoredPath(sourcePath: string) {
  const prefix = "storage://uploads/";
  if (!sourcePath.startsWith(prefix)) return null;

  const relative = sourcePath.slice(prefix.length);
  const absolute = path.resolve(UPLOAD_ROOT, relative);
  const root = path.resolve(UPLOAD_ROOT);
  if (!absolute.startsWith(root + path.sep)) return null;
  return absolute;
}

function contentDisposition(filename: string) {
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `inline; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const document = await prisma.document.findFirst({
    where: { id, userId: user.id },
  });

  if (!document) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const storedPath = resolveStoredPath(document.sourcePath);
  if (!storedPath) {
    return NextResponse.json(
      { error: "Original file is not available for this document. Re-upload it to enable file opening." },
      { status: 404 },
    );
  }

  try {
    const [file, info] = await Promise.all([readFile(storedPath), stat(storedPath)]);
    return new NextResponse(file, {
      headers: {
        "Content-Type": document.mimeType || "application/octet-stream",
        "Content-Length": String(info.size),
        "Content-Disposition": contentDisposition(document.title),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Original file is missing from storage. Re-upload it to enable file opening." },
      { status: 404 },
    );
  }
}
