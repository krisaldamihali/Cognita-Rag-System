import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStoredProfile } from "@/lib/ai/cognitive-mirror";
import { groupInterests, INTEREST_GROUPS } from "@/lib/interests/categorize";

type DashboardActivity = {
  type: "chat" | "document" | "interest" | "profile" | "thought";
  title: string;
  when: string;
  href: string;
};

function parseTags(value: string | null) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((tag) => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

function relativeTime(date: Date) {
  const diff = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "just now";
  if (diff < hour) return `${Math.floor(diff / minute)} min ago`;
  if (diff < day) return `${Math.floor(diff / hour)} hr ago`;
  if (diff < day * 2) return "yesterday";
  return `${Math.floor(diff / day)} days ago`;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [
    documentCount,
    savedInterestCount,
    knowledgeNodeCount,
    thoughtCount,
    chunkCount,
    recentDocuments,
    recentInterests,
    recentThoughts,
    recentMessages,
    profile,
  ] = await Promise.all([
    prisma.document.count({ where: { userId: user.id } }),
    prisma.savedInterest.count({ where: { userId: user.id } }),
    prisma.knowledgeNode.count({ where: { userId: user.id } }),
    prisma.thoughtEvent.count({ where: { userId: user.id } }),
    prisma.chunk.count({ where: { document: { userId: user.id } } }),
    prisma.document.findMany({
      where: { userId: user.id },
      include: { _count: { select: { chunks: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.savedInterest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.thoughtEvent.findMany({
      where: { userId: user.id },
      orderBy: { occurredAt: "desc" },
      take: 5,
    }),
    prisma.message.findMany({
      where: { conversation: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    getStoredProfile(user.id),
  ]);

  const activities: DashboardActivity[] = [
    ...recentMessages.map((message) => ({
      type: "chat" as const,
      title:
        message.role === "user"
          ? `Asked: ${message.content.slice(0, 90)}${message.content.length > 90 ? "..." : ""}`
          : `Cognita answered: ${message.content.slice(0, 80)}${message.content.length > 80 ? "..." : ""}`,
      when: relativeTime(message.createdAt),
      href: "/workspace/chat",
    })),
    ...recentDocuments.map((doc) => ({
      type: "document" as const,
      title: `Uploaded ${doc.title} · ${doc._count.chunks} chunks · ${doc.status.toLowerCase()}`,
      when: relativeTime(doc.createdAt),
      href: "/workspace/documents",
    })),
    ...recentInterests.map((interest) => ({
      type: "interest" as const,
      title: `Saved interest: ${interest.title}`,
      when: relativeTime(interest.createdAt),
      href: "/workspace/interests",
    })),
    ...recentThoughts.map((thought) => ({
      type: "thought" as const,
      title: `${thought.kind}: ${thought.title}`,
      when: relativeTime(thought.occurredAt),
      href: "/workspace/mirror",
    })),
  ]
    .sort((a, b) => {
      const aDate =
        recentMessages.find((x) => a.title.includes(x.content.slice(0, 20)))?.createdAt ??
        recentDocuments.find((x) => a.title.includes(x.title))?.createdAt ??
        recentInterests.find((x) => a.title.includes(x.title))?.createdAt ??
        recentThoughts.find((x) => a.title.includes(x.title))?.occurredAt ??
        new Date(0);
      const bDate =
        recentMessages.find((x) => b.title.includes(x.content.slice(0, 20)))?.createdAt ??
        recentDocuments.find((x) => b.title.includes(x.title))?.createdAt ??
        recentInterests.find((x) => b.title.includes(x.title))?.createdAt ??
        recentThoughts.find((x) => b.title.includes(x.title))?.occurredAt ??
        new Date(0);
      return bDate.getTime() - aDate.getTime();
    })
    .slice(0, 6);

  const groupedInterests = groupInterests(recentInterests);
  const interestClusters = INTEREST_GROUPS.map((group) => {
    const items = groupedInterests.get(group) ?? [];
    return {
      group,
      count: items.length,
      items: items.slice(0, 3).map((item) => ({
        id: item.id,
        title: item.title,
        excerpt: item.excerpt,
      })),
    };
  }).filter((cluster) => cluster.count > 0);

  const tagCounts = new Map<string, number>();
  for (const interest of recentInterests) {
    for (const tag of parseTags(interest.tags)) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  const derivedInterests =
    profile?.dominantInterests.length
      ? profile.dominantInterests
      : [...tagCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([label, count]) => ({ label, weight: Math.min(100, 45 + count * 12) }));

  const latestInterest = recentInterests[0];
  const latestDoc = recentDocuments[0];
  const topInterest = derivedInterests[0];

  const suggestions = [
    latestInterest && {
      kind: "interest",
      title: `Continue: ${latestInterest.title}`,
      body: latestInterest.excerpt,
      cta: "Continue thinking",
      href: "/workspace/continue",
    },
    latestDoc && {
      kind: "document",
      title: `Latest document: ${latestDoc.title}`,
      body: latestDoc.summary ?? `${latestDoc._count.chunks} indexed chunks are ready for chat and retrieval.`,
      cta: "Open documents",
      href: "/workspace/documents",
    },
    topInterest && {
      kind: "profile",
      title: `Profile pattern: ${topInterest.label}`,
      body: profile?.summary ?? "This pattern comes from your saved interests and uploaded knowledge.",
      cta: "Open mirror",
      href: "/workspace/mirror",
    },
  ].filter(Boolean);

  return NextResponse.json({
    user: { name: user.name, email: user.email },
    stats: {
      documents: documentCount,
      savedInterests: savedInterestCount,
      memoryNodes: knowledgeNodeCount,
      chunks: chunkCount,
      thoughts: thoughtCount,
    },
    summary:
      documentCount || savedInterestCount || profile
        ? `Cognita is using ${documentCount} document${documentCount === 1 ? "" : "s"}, ${savedInterestCount} saved interest${savedInterestCount === 1 ? "" : "s"}, and ${chunkCount} indexed chunk${chunkCount === 1 ? "" : "s"} from your workspace.`
        : "Upload documents, chat with them, and save useful insights to build your profile.",
    suggestions,
    activity: activities,
    interests: derivedInterests.slice(0, 5),
    interestClusters,
    graph: {
      nodes: knowledgeNodeCount,
      chunks: chunkCount,
      thoughts: thoughtCount,
      updatedAt: profile ? "Profile is available" : "Profile has not been built yet",
    },
  });
}
