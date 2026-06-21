import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { continueThought } from "@/lib/ai/cognitive-mirror";

const schema = z.object({ prompt: z.string().trim().min(1) });

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = schema.parse(await req.json());
  const answer = await continueThought({ userId: user.id, prompt: body.prompt });
  return NextResponse.json({ answer });
}
