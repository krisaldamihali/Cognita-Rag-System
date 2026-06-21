import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { buildCognitiveProfile, getStoredProfile } from "@/lib/ai/cognitive-mirror";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const rebuild = url.searchParams.get("rebuild") === "1";
  const profile = rebuild ? await buildCognitiveProfile(user.id) : (await getStoredProfile(user.id)) ?? (await buildCognitiveProfile(user.id));
  return NextResponse.json({ profile });
}
