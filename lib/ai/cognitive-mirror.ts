import { categorizeInterest } from "@/lib/interests/categorize";
import { embedTexts, generateText, safeJson } from "@/lib/ai/rag";
import { normalizeConfidence } from "@/lib/confidence";
import { prisma } from "@/lib/prisma";

export type CognitiveProfile = {
  archetype: string;
  summary: string;
  writingStyle: { tone: string; verbosity: number; metaphorDensity: number };
  reasoningPatterns: string[];
  dominantInterests: { label: string; weight: number }[];
  creativityVector: number[];
  decisionStyle: "intuitive" | "analytical" | "balanced";
  predictions: { title: string; body: string; confidence: number }[];
};

export async function buildCognitiveProfile(userId: string): Promise<CognitiveProfile> {
  const [saved, thoughts, docs, messages] = await Promise.all([
    prisma.savedInterest.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 80 }),
    prisma.thoughtEvent.findMany({ where: { userId }, orderBy: { occurredAt: "desc" }, take: 80 }),
    prisma.document.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.message.findMany({
      where: { conversation: { userId } },
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
  ]);

  const corpus = [
    ...saved.map((x) => `${x.title}\n${x.excerpt}\n${x.tags ?? ""}`),
    ...thoughts.map((x) => `${x.kind}: ${x.title}\n${x.content}`),
    ...docs.map((x) => `${x.title}\n${x.summary ?? ""}`),
    ...messages.map((x) => `${x.role}: ${x.content}`),
  ].filter(Boolean);

  const profile = heuristicProfile(corpus);
  if (corpus.length >= 3) {
    try {
      const prompt = `Build a cognitive profile from this user's saved interests, documents, and conversations.
Return strict JSON with keys: archetype, summary, writingStyle {tone, verbosity, metaphorDensity}, reasoningPatterns array, dominantInterests array of {label, weight}, decisionStyle, predictions array of {title, body, confidence}.
Use weights 0-100 for dominantInterests. Use confidence 0-1 (decimal) for predictions. Decision style must be intuitive, analytical, or balanced.

DATA:
${corpus.slice(0, 45).join("\n\n---\n\n")}`;
      const text = await generateText(prompt);
      const json = extractJson(text);
      if (json) Object.assign(profile, normalizeProfile(json, profile));
    } catch (error) {
      console.warn("Cognitive LLM profile failed, using heuristic profile.", error);
    }
  }

  const [creativityVector] = await embedTexts([corpus.join("\n").slice(0, 12000) || "empty cognitive profile"]);
  profile.creativityVector = creativityVector.slice(0, 24);

  await prisma.cognitiveProfile.upsert({
    where: { userId },
    create: {
      userId,
      writingStyle: JSON.stringify(profile.writingStyle),
      reasoningPatterns: JSON.stringify(profile.reasoningPatterns),
      creativityVector: JSON.stringify(profile.creativityVector),
      dominantInterests: JSON.stringify(profile.dominantInterests),
      decisionStyle: JSON.stringify({ value: profile.decisionStyle, archetype: profile.archetype, summary: profile.summary, predictions: profile.predictions }),
    },
    update: {
      writingStyle: JSON.stringify(profile.writingStyle),
      reasoningPatterns: JSON.stringify(profile.reasoningPatterns),
      creativityVector: JSON.stringify(profile.creativityVector),
      dominantInterests: JSON.stringify(profile.dominantInterests),
      decisionStyle: JSON.stringify({ value: profile.decisionStyle, archetype: profile.archetype, summary: profile.summary, predictions: profile.predictions }),
    },
  });

  return profile;
}

export async function getStoredProfile(userId: string): Promise<CognitiveProfile | null> {
  const row = await prisma.cognitiveProfile.findUnique({ where: { userId } });
  if (!row) return null;
  const decision = safeJson<{ value?: CognitiveProfile["decisionStyle"]; archetype?: string; summary?: string; predictions?: CognitiveProfile["predictions"] }>(
    row.decisionStyle,
    {},
  );
  return {
    archetype: decision.archetype ?? "Emerging Thinker",
    summary: decision.summary ?? "The profile is still forming. Save more interests and chat with your documents.",
    writingStyle: safeJson(row.writingStyle, { tone: "emerging", verbosity: 0.5, metaphorDensity: 0.3 }),
    reasoningPatterns: safeJson(row.reasoningPatterns, []),
    dominantInterests: safeJson(row.dominantInterests, []),
    creativityVector: safeJson(row.creativityVector, []),
    decisionStyle: decision.value ?? "balanced",
    predictions: (decision.predictions ?? []).map((prediction) => ({
      ...prediction,
      confidence: normalizeConfidence(prediction.confidence),
    })),
  };
}

export async function saveInterest(args: {
  userId: string;
  sourceType: string;
  sourceId: string;
  title: string;
  excerpt: string;
  tags?: string[];
  documentGroup?: string | null;
}) {
  let documentGroup = args.documentGroup ?? null;
  if (!documentGroup && args.sourceType === "document") {
    const doc = await prisma.document.findFirst({
      where: { id: args.sourceId, userId: args.userId },
      select: { group: true },
    });
    documentGroup = doc?.group ?? null;
  }

  const categorized = categorizeInterest({
    title: args.title,
    excerpt: args.excerpt,
    sourceType: args.sourceType,
    documentGroup,
  });
  const tags = args.tags?.length ? [...new Set([...categorized.tags, ...args.tags])] : categorized.tags;

  const interest = await prisma.savedInterest.create({
    data: {
      userId: args.userId,
      sourceType: args.sourceType,
      sourceId: args.sourceId,
      title: args.title,
      excerpt: args.excerpt,
      tags: JSON.stringify(tags),
    },
  });
  await prisma.thoughtEvent.create({
    data: {
      userId: args.userId,
      kind: "insight",
      title: args.title,
      content: args.excerpt,
    },
  });
  await buildCognitiveProfile(args.userId);
  return interest;
}

export async function continueThought(args: { userId: string; prompt: string }): Promise<string> {
  const profile = (await getStoredProfile(args.userId)) ?? (await buildCognitiveProfile(args.userId));
  const saved = await prisma.savedInterest.findMany({ where: { userId: args.userId }, orderBy: { createdAt: "desc" }, take: 20 });
  return generateText(`Continue this unfinished thought as a brainstorming partner. Match the user's cognitive style but keep the output easy to scan.

USER PROFILE:
${JSON.stringify(profile, null, 2)}

RECENT SAVED INTERESTS:
${saved.map((x) => `- ${x.title}: ${x.excerpt}`).join("\n")}

UNFINISHED THOUGHT:
${args.prompt}

FORMAT (markdown only):
## Continued thought
2-3 short paragraphs that extend the idea naturally.

## Directions to explore
- 3-5 concrete brainstorm bullets

## Open questions
- 2-4 questions worth thinking through next

RULES:
- Do NOT use horizontal rules (---, ***, ___).
- Do NOT use decorative asterisks or ASCII dividers.
- Use ## headings and - bullet lists only for structure.
- Keep tone practical and generative, not academic.`);
}

export async function analyzeRisk(args: { userId: string; a: string; b: string }) {
  const profile = (await getStoredProfile(args.userId)) ?? (await buildCognitiveProfile(args.userId));
  const report = await generateText(`Compare two documents and return a practical, readable report for the user.

COGNITIVE PROFILE:
${JSON.stringify(profile)}

DOCUMENT A:
${args.a}

DOCUMENT B:
${args.b}

Use exactly these markdown sections (## headings) in this order:

## Side-by-side comparison
Include exactly ONE comparison table (5-7 rows). Use this format — each row on a single line, no line breaks inside cells:
| Aspect | Document A | Document B | Notes |
| --- | --- | --- | --- |
| Purpose | brief point | brief point | optional note |
| Scope | brief point | brief point | optional note |

Table rules: 4 columns only (Aspect, Document A, Document B, Notes). Every row must start with | and end with |. Put the separator row (| --- |) immediately after the header. Do not add extra empty columns or weight percentages in the table.

## Conflicts
- 3-5 bullets on tensions, contradictions, or incompatible assumptions

## Weaknesses
- 3-5 bullets on gaps, risks, or fragile areas in each document

## Missing evidence
- 3-5 bullets on what is not stated but would be needed to act confidently

## Success probability
Write as short prose plus bullets — NOT a table:
**Scenario:** one line
**Probability:** percentage and label (High / Medium / Low)
**Key factors:** 3-5 bullets explaining the score (no weight columns, no pipe tables)

## Innovation potential
- 3-5 bullets on creative combinations, opportunities, or novel angles

RULES:
- Use only ONE markdown table (in Side-by-side comparison). All other sections use bullets or short prose.
- Do NOT use horizontal rules (---, ***, ___) outside the table separator row.
- Do NOT split table rows across multiple lines.
- Do NOT use decorative symbols, ASCII dividers, or blank lines between every line.
- Use ## for section titles and - for lists elsewhere.
- Be direct, complete, and easy to scan.`);
  return { report };
}

function heuristicProfile(corpus: string[]): CognitiveProfile {
  const text = corpus.join("\n").toLowerCase();
  const tags = extractTags(text);
  const dominantInterests = tags.slice(0, 8).map((label, i) => ({ label, weight: Math.max(28, 92 - i * 8) }));
  const analytical = count(text, ["analysis", "risk", "compare", "system", "architecture", "evidence", "model"]);
  const creative = count(text, ["idea", "creative", "story", "design", "vision", "innovation", "metaphor"]);
  const decisionStyle = analytical > creative * 1.3 ? "analytical" : creative > analytical * 1.3 ? "intuitive" : "balanced";

  return {
    archetype: dominantInterests.length ? "Reflective Builder" : "Emerging Thinker",
    summary: corpus.length
      ? "Your profile is being built from saved insights, uploaded documents, and conversations."
      : "Start by uploading documents, chatting with them, and saving useful insights.",
    writingStyle: {
      tone: creative > analytical ? "exploratory and idea-driven" : "direct and analytical",
      verbosity: Math.min(1, Math.max(0.2, text.length / 12000)),
      metaphorDensity: Math.min(1, creative / Math.max(1, analytical + creative)),
    },
    reasoningPatterns: [
      analytical ? "systems thinking" : "pattern seeking",
      creative ? "generative ideation" : "evidence-led refinement",
      "semantic association",
    ],
    dominantInterests,
    creativityVector: [],
    decisionStyle,
    predictions: dominantInterests.slice(0, 3).map((x) => ({
      title: `Next direction: ${x.label}`,
      body: `Your saved material suggests more work around ${x.label}.`,
      confidence: x.weight / 100,
    })),
  };
}

function extractTags(text: string) {
  const stop = new Set("the and for with that this from have into your you are was were dhe per nje nga mbi nuk apo".split(" "));
  const counts = new Map<string, number>();
  for (const match of text.toLowerCase().matchAll(/[a-z0-9_\u00c0-\u024f][a-z0-9_\u00c0-\u024f-]{2,}/g)) {
    const word = match[0].replace(/^-|-$/g, "");
    if (stop.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word]) => word);
}

function count(text: string, words: string[]) {
  return words.reduce((sum, word) => sum + (text.match(new RegExp(`\\b${word}\\b`, "g"))?.length ?? 0), 0);
}

function extractJson(text: string) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function normalizeProfile(input: any, fallback: CognitiveProfile): Partial<CognitiveProfile> {
  return {
    archetype: typeof input.archetype === "string" ? input.archetype : fallback.archetype,
    summary: typeof input.summary === "string" ? input.summary : fallback.summary,
    writingStyle: input.writingStyle ?? fallback.writingStyle,
    reasoningPatterns: Array.isArray(input.reasoningPatterns) ? input.reasoningPatterns : fallback.reasoningPatterns,
    dominantInterests: Array.isArray(input.dominantInterests) ? input.dominantInterests : fallback.dominantInterests,
    decisionStyle: ["intuitive", "analytical", "balanced"].includes(input.decisionStyle) ? input.decisionStyle : fallback.decisionStyle,
    predictions: Array.isArray(input.predictions)
      ? input.predictions.map((prediction: { title?: string; body?: string; confidence?: unknown }) => ({
          title: typeof prediction.title === "string" ? prediction.title : "",
          body: typeof prediction.body === "string" ? prediction.body : "",
          confidence: normalizeConfidence(prediction.confidence),
        }))
      : fallback.predictions,
  };
}
