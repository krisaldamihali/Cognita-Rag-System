import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

const PYTHON_RAG_URL = process.env.PYTHON_RAG_URL ?? "http://127.0.0.1:8001";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { image, mimeType, prompt, question } = body;

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const response = await fetch(`${PYTHON_RAG_URL}/analyze-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image, mimeType, prompt, question }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.warn("[api/analyze-image] Analysis failed:", data.error ?? data);
      return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.warn("[api/analyze-image] Request failed:", error);
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
