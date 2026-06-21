import { NextResponse } from "next/server";
import { File } from "node:buffer";
import { requireUser } from "@/lib/auth";

const STT_MODELS = (
  process.env.GEMINI_STT_FALLBACK_CHAIN ||
  process.env.GEMINI_STT_MODEL ||
  "gemini-2.5-flash,gemini-2.0-flash"
)
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

function cleanTranscript(text: string) {
  return text
    .replace(/^["'`\s]+|["'`\s]+$/g, "")
    .replace(/^transcript:\s*/i, "")
    .trim();
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("[voice/stt] GEMINI_API_KEY is missing.");
    return NextResponse.json({ transcript: "" });
  }

  const form = await req.formData();
  const audio = form.get("audio");
  const language = String(form.get("language") || "auto");

  if (!(audio instanceof File)) {
    return NextResponse.json({ error: "Missing audio file." }, { status: 400 });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: "Audio is too large." }, { status: 413 });
  }

  const audioBuffer = Buffer.from(await audio.arrayBuffer());
  const prompt =
    language === "sq-AL"
      ? "Transcribe this speech exactly in Albanian. Return only the transcript text."
      : language === "en-US"
        ? "Transcribe this speech exactly in English. Return only the transcript text."
        : "Transcribe this speech exactly. It may be Albanian or English. Return only the transcript text.";

  let data: { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; error?: { message?: string } } | null = null;
  let status = 500;
  for (const model of STT_MODELS) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: audio.type || "audio/wav",
                    data: audioBuffer.toString("base64"),
                  },
                },
              ],
            },
          ],
        }),
      },
    );

    data = await response.json().catch(() => null);
    status = response.status;
    if (response.ok) break;
  }

  if (!data?.candidates) {
    console.warn("[voice/stt] Gemini did not return candidates:", data?.error?.message || status);
    return NextResponse.json({ transcript: "" });
  }

  const transcript = cleanTranscript(
    data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join(" ") || "",
  );

  return NextResponse.json({ transcript });
}
