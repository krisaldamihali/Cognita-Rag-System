import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { analyzeRisk } from "@/lib/ai/cognitive-mirror";

const schema = z.object({ a: z.string().trim().min(1), b: z.string().trim().min(1) });

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = schema.parse(await req.json());
  const result = await analyzeRisk({ userId: user.id, a: body.a, b: body.b });
  return NextResponse.json(result);
}
