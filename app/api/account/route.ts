import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().max(120).nullable().optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    user: {
      name: user.name,
      email: user.email,
      accountType: user.accountType,
      createdAt: user.createdAt,
    },
  });
}

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.parse(await req.json());
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { name: body.name || null },
  });

  return NextResponse.json({
    user: {
      name: updated.name,
      email: updated.email,
      accountType: updated.accountType,
      createdAt: updated.createdAt,
    },
  });
}
