import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { answerWithRag } from "@/lib/ai/rag";

const schema = z.object({
  message: z.string().trim().min(1),
  conversationId: z.string().nullable().optional(),
  imageContext: z.string().trim().optional(),
});

function parseCitations(value: string | null) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");

  if (conversationId) {
    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: user.id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messages: conversation.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          citations: parseCitations(message.citations),
          createdAt: message.createdAt,
        })),
      },
    });
  }

  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { messages: true } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { content: true, createdAt: true },
      },
    },
    take: 50,
  });

  return NextResponse.json({
    conversations: conversations.map((conversation) => ({
      id: conversation.id,
      title: conversation.title,
      updatedAt: conversation.updatedAt,
      messageCount: conversation._count.messages,
      preview: conversation.messages[0]?.content ?? "",
    })),
  });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = schema.parse(await req.json());
    if (req.signal.aborted) {
      return NextResponse.json({ cancelled: true }, { status: 499 });
    }

    const conversation = body.conversationId
      ? await prisma.conversation.findFirst({ where: { id: body.conversationId, userId: user.id } })
      : await prisma.conversation.create({
          data: { userId: user.id, title: body.message.slice(0, 80) || "New conversation" },
        });

    if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const userMessage = await prisma.message.create({
      data: { conversationId: conversation.id, role: "user", content: body.message },
    });
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    if (req.signal.aborted) {
      return NextResponse.json({ cancelled: true, conversationId: conversation.id }, { status: 499 });
    }

    const result = await answerWithRag({
      userId: user.id,
      question: body.message,
      conversationId: conversation.id,
      imageContext: body.imageContext,
      signal: req.signal,
    });

    if (req.signal.aborted) {
      return NextResponse.json({ cancelled: true, conversationId: conversation.id }, { status: 499 });
    }

    const assistant = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: result.answer,
        citations: JSON.stringify(result.citations),
      },
    });

    return NextResponse.json({
      conversationId: conversation.id,
      userMessageId: userMessage.id,
      message: assistant,
      answer: result.answer,
      citations: result.citations,
      llmStatus: result.llm_status ?? null,
      model: "model" in result ? (result as { model?: string }).model ?? null : null,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return NextResponse.json({ cancelled: true }, { status: 499 });
    }
    if (req.signal.aborted) {
      return NextResponse.json({ cancelled: true }, { status: 499 });
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid message." }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Chat failed";
    console.warn("[api/chat] Chat request failed:", error);
    const isServiceError =
      /api|claude|anthropic|temporarily|unavailable|503|429|overloaded|rate limit/i.test(message);
    return NextResponse.json(
      {
        error: isServiceError
          ? "The AI service is temporarily unavailable. Please wait a moment and try again."
          : message,
      },
      { status: isServiceError ? 503 : 500 },
    );
  }
}

export async function DELETE(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  if (!conversationId) return NextResponse.json({ error: "Missing conversationId" }, { status: 400 });

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId: user.id },
  });
  if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

  await prisma.conversation.delete({ where: { id: conversationId } });
  return NextResponse.json({ ok: true });
}
