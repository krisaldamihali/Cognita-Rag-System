import { NextRequest, NextResponse } from "next/server";
import { HISTOLOGY_EXAMPLES } from "@/lib/histology-examples";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  const example = HISTOLOGY_EXAMPLES.find((item) => item.id === id);
  if (!example) {
    return NextResponse.json({ error: "Unknown example" }, { status: 404 });
  }

  const upstream = await fetch(example.src, { cache: "force-cache" });
  if (!upstream.ok) {
    return NextResponse.json({ error: `Could not fetch sample (${upstream.status})` }, { status: 502 });
  }

  const bytes = await upstream.arrayBuffer();
  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
