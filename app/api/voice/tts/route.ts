import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";

const TTS_MODELS = (
  process.env.GEMINI_TTS_FALLBACK_CHAIN ||
  process.env.GEMINI_TTS_MODEL ||
  "gemini-2.5-flash-preview-tts"
)
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);
const TTS_VOICE = process.env.GEMINI_TTS_VOICE || "Kore";
const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

const schema = z.object({
  text: z.string().trim().min(1).max(5000),
  language: z.enum(["sq-AL", "en-US", "auto"]).optional().default("auto"),
});

function wavFromPcm(pcm: Buffer) {
  const header = Buffer.alloc(44);
  const byteRate = (SAMPLE_RATE * CHANNELS * BITS_PER_SAMPLE) / 8;
  const blockAlign = (CHANNELS * BITS_PER_SAMPLE) / 8;

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(CHANNELS, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(BITS_PER_SAMPLE, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}

function speechPrompt(text: string, language: string) {
  const instruction =
    language === "sq-AL"
      ? "Read this in natural Albanian, clearly and calmly. Do not translate or add anything:"
      : language === "en-US"
        ? "Read this in natural English, clearly and calmly. Do not translate or add anything:"
        : "Read this clearly and calmly in the same language as the text. Do not translate or add anything:";

  return `${instruction}\n\n${text}`;
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("[voice/tts] GEMINI_API_KEY is missing.");
    return new NextResponse(null, { status: 204 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid text for text-to-speech." }, { status: 400 });
  }

  let data: { candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string } }> } }>; error?: { message?: string } } | null = null;
  let status = 500;
  for (const model of TTS_MODELS) {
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
              parts: [{ text: speechPrompt(parsed.data.text, parsed.data.language) }],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: TTS_VOICE,
                },
              },
            },
          },
        }),
      },
    );

    data = await response.json().catch(() => null);
    status = response.status;
    if (response.ok) break;
  }

  if (!data?.candidates) {
    console.warn("[voice/tts] Gemini did not return candidates:", data?.error?.message || status);
    return new NextResponse(null, { status: 204 });
  }

  const audioBase64 = data?.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData?.data;
  if (!audioBase64) {
    console.warn("[voice/tts] Gemini returned no audio part.");
    return new NextResponse(null, { status: 204 });
  }

  const wav = wavFromPcm(Buffer.from(audioBase64, "base64"));
  return new NextResponse(wav, {
    headers: {
      "Content-Type": "audio/wav",
      "Cache-Control": "no-store",
    },
  });
}
