import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

const PYTHON_RAG_URL = process.env.PYTHON_RAG_URL ?? "http://127.0.0.1:8001";
const TUMOR_FETCH_TIMEOUT_MS = 5 * 60 * 1000;

function tumorFetchHint(message: string): string {
  if (!/fetch failed|ECONNREFUSED|ECONNRESET|aborted|timeout/i.test(message)) {
    return "";
  }
  return (
    " Ensure Python RAG is running (python python_rag/server.py). " +
    "The first tumor run downloads the Phikon model (~1GB) and can take 2–3 minutes — wait for " +
    `"[tumor] Model ready" in the Python terminal, then retry. (${PYTHON_RAG_URL})`
  );
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { image, includeAttention } = body;

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TUMOR_FETCH_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${PYTHON_RAG_URL}/predict-tumor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, includeAttention: Boolean(includeAttention) }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const raw = await response.text();
    let data: { error?: string };
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      return NextResponse.json(
        { error: `Python RAG returned invalid JSON (${response.status}): ${raw.slice(0, 200)}` },
        { status: 502 },
      );
    }

    if (!response.ok) {
      const err = data.error ?? `Prediction failed (${response.status})`;
      return NextResponse.json({ error: err + tumorFetchHint(err) }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: message + tumorFetchHint(message) },
      { status: 500 },
    );
  }
}
