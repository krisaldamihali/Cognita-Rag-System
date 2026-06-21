import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";

const PYTHON_RAG_URL = process.env.PYTHON_RAG_URL || "http://127.0.0.1:8001";

const bodySchema = z.object({
  currentContext: z.string().trim().optional(),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let currentContext: string | undefined;
  try {
    const raw = await req.json();
    currentContext = bodySchema.parse(raw).currentContext;
  } catch {
    currentContext = undefined;
  }

  try {
    const res = await fetch(`${PYTHON_RAG_URL}/cognitive/forgotten-ideas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user.id,
        currentContext,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "Forgotten ideas request failed" },
        { status: res.status },
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.warn("Forgotten ideas proxy failed:", err);
    return NextResponse.json(
      { error: "Could not reach the Python RAG service. Is it running?" },
      { status: 502 },
    );
  }
}
