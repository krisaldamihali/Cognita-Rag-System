import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveInterest } from "@/lib/ai/cognitive-mirror";

const schema = z.object({
  sourceType: z.string().default("manual"),
  sourceId: z.string().default("manual"),
  title: z.string().trim().min(1),
  excerpt: z.string().trim().min(1),
  tags: z.array(z.string()).optional(),
  documentGroup: z.string().nullable().optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const interests = await prisma.savedInterest.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ interests });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = schema.parse(await req.json());
  const existing = await prisma.savedInterest.findFirst({
    where: {
      userId: user.id,
      sourceType: body.sourceType,
      sourceId: body.sourceId,
    },
  });
  if (existing) return NextResponse.json({ interest: existing, existing: true });
  const interest = await saveInterest({ userId: user.id, ...body });
  return NextResponse.json({ interest });
}

export async function DELETE(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const sourceType = url.searchParams.get("sourceType");
  const sourceId = url.searchParams.get("sourceId");

  if (id) {
    await prisma.savedInterest.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  }

  if (!sourceType || !sourceId) {
    return NextResponse.json({ error: "Interest id or source is required" }, { status: 400 });
  }

  await prisma.savedInterest.deleteMany({
    where: {
      userId: user.id,
      sourceType,
      sourceId,
    },
  });

  return NextResponse.json({ ok: true });
}
