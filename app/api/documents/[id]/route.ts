import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { removeDocument } from "@/lib/documents/remove-document";

const patchSchema = z.object({
  group: z.string().trim().max(80).nullable(),
});
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const document = await prisma.document.findFirst({
    where: { id, userId: user.id },
    include: {
      chunks: {
        orderBy: { ordinal: "asc" },
        select: {
          id: true,
          ordinal: true,
          content: true,
          tokens: true,
        },
      },
    },
  });

  if (!document) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json({ document });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = patchSchema.parse(await req.json());
  const document = await prisma.document.findFirst({ where: { id, userId: user.id } });
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  const updated = await prisma.document.update({
    where: { id },
    data: { group: body.group?.trim() || null },
    include: { _count: { select: { chunks: true } } },
  });

  return NextResponse.json({ document: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const document = await prisma.document.findFirst({ where: { id, userId: user.id } });
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  await removeDocument({
    documentId: id,
    userId: user.id,
    sourcePath: document.sourcePath,
  });

  return NextResponse.json({ ok: true });
}
