/** Automatic interest grouping — mirrors document group keywords. */

export const INTEREST_GROUPS = [
  "Finance",
  "Healthcare",
  "Human Resources",
  "Research",
  "Education",
  "Legal",
  "Product",
  "Technical",
  "Marketing",
  "Operations",
  "Personal",
  "General",
] as const;

export type InterestGroup = (typeof INTEREST_GROUPS)[number];

const GROUP_KEYWORDS: Record<InterestGroup, string[]> = {
  Finance: ["finance", "financial", "budget", "invoice", "bank", "cash", "revenue", "profit", "tax", "investment", "accounting"],
  Healthcare: ["medical", "medicine", "health", "healthcare", "clinical", "patient", "diagnosis", "treatment", "hospital", "doctor", "nurse", "therapy", "tumor", "pathology", "histology", "radiology", "pharma", "drug", "prescription", "lab result", "blood test", "medical report", "mjekesi", "shendetesi", "pacient", "diagnoze", "trajtim", "spital"],
  "Human Resources": ["hr", "human resources", "recruiting", "recruitment", "hiring", "candidate", "cv", "resume", "curriculum vitae", "employee", "employment", "onboarding", "payroll", "benefits", "performance review", "job description", "offer letter", "work contract", "employment contract", "staff", "personnel", "interview", "rekrutime", "punesim", "kandidat", "kontrate pune"],
  Research: ["research", "paper", "study", "thesis", "abstract", "methodology", "literature", "experiment", "analysis", "hypothesis"],
  Education: ["education", "school", "university", "course", "curriculum", "lesson", "lecture", "assignment", "exam", "student", "teacher", "training", "certificate", "learning", "academic"],
  Legal: ["legal", "contract", "agreement", "policy", "terms", "compliance", "law", "regulation", "liability", "clause", "nda", "lease", "service agreement", "kontrate", "marreveshje", "ligjor"],
  Product: ["product", "roadmap", "feature", "requirements", "user story", "specification", "design", "release", "sprint"],
  Technical: ["technical", "engineering", "software", "code", "api", "architecture", "system", "database", "infrastructure", "deployment", "security", "bug", "server", "frontend", "backend", "devops"],
  Marketing: ["marketing", "brand", "campaign", "content", "seo", "social media", "advertising", "audience", "positioning", "copywriting", "funnel", "lead", "newsletter"],
  Operations: ["operations", "process", "workflow", "sop", "procedure", "logistics", "inventory", "procurement", "vendor", "supply", "delivery", "planning", "schedule"],
  Personal: ["journal", "diary", "memoir", "personal", "reflection", "goal", "habit", "life", "family"],
  General: [],
};

const SOURCE_GROUP_HINTS: Record<string, InterestGroup> = {
  document: "General",
  message: "General",
  manual: "Personal",
};

export function categorizeInterest(args: {
  title: string;
  excerpt: string;
  sourceType?: string;
  documentGroup?: string | null;
}): { group: InterestGroup; tags: string[] } {
  if (args.documentGroup && isInterestGroup(args.documentGroup)) {
    return { group: args.documentGroup, tags: buildTags(args.documentGroup, args.title, args.excerpt) };
  }

  const text = `${args.title} ${args.excerpt}`.toLowerCase();
  let bestGroup: InterestGroup = SOURCE_GROUP_HINTS[args.sourceType ?? ""] ?? "General";
  let bestScore = 0;

  for (const [group, keywords] of Object.entries(GROUP_KEYWORDS) as [InterestGroup, string[]][]) {
    if (group === "General") continue;
    const score = keywords.reduce((sum, keyword) => (text.includes(keyword) ? sum + 1 : sum), 0);
    if (score > bestScore) {
      bestScore = score;
      bestGroup = group;
    }
  }

  return { group: bestGroup, tags: buildTags(bestGroup, args.title, args.excerpt) };
}

export function parseInterestTags(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((tag) => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

export function interestGroupFromTags(tags: string[]): InterestGroup {
  const groupTag = tags.find((tag) => tag.startsWith("group:"));
  if (groupTag) {
    const group = groupTag.slice("group:".length);
    if (isInterestGroup(group)) return group;
  }
  return "General";
}

export function resolveInterestGroup(item: {
  title: string;
  excerpt: string;
  tags: string | null;
  sourceType: string;
}): InterestGroup {
  const tags = parseInterestTags(item.tags);
  if (tags.some((tag) => tag.startsWith("group:"))) {
    return interestGroupFromTags(tags);
  }
  return categorizeInterest({
    title: item.title,
    excerpt: item.excerpt,
    sourceType: item.sourceType,
  }).group;
}

export function groupInterests<T extends { tags: string | null; title: string; excerpt: string; sourceType: string }>(
  items: T[],
): Map<InterestGroup, T[]> {
  const grouped = new Map<InterestGroup, T[]>();
  for (const group of INTEREST_GROUPS) grouped.set(group, []);

  for (const item of items) {
    const group = resolveInterestGroup(item);
    grouped.get(group)!.push(item);
  }

  return grouped;
}

function buildTags(group: InterestGroup, title: string, excerpt: string): string[] {
  const tags = new Set<string>([`group:${group}`]);
  if (group !== "General") tags.add(group);

  const keywords = extractKeywords(`${title} ${excerpt}`);
  for (const keyword of keywords.slice(0, 4)) tags.add(keyword);
  return [...tags];
}

function extractKeywords(text: string): string[] {
  const stop = new Set("the and for with that this from have into your you are was were dhe per nje nga mbi nuk apo".split(" "));
  const counts = new Map<string, number>();
  for (const match of text.toLowerCase().matchAll(/[a-z0-9_\u00c0-\u024f][a-z0-9_\u00c0-\u024f-]{2,}/g)) {
    const word = match[0].replace(/^-|-$/g, "");
    if (stop.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);
}

function isInterestGroup(value: string): value is InterestGroup {
  return (INTEREST_GROUPS as readonly string[]).includes(value);
}
