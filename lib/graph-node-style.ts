import type { GraphNodeInput } from "@/components/three/semantic-graph";

export type GraphNodeCategory = "document" | "entity" | "concept" | "general";

export const GRAPH_NODE_COLORS: Record<GraphNodeCategory, string> = {
  document: "#6366f1",
  entity: "#10b981",
  concept: "#8b5cf6",
  general: "#ec4899",
};

export const GRAPH_LEGEND_ITEMS: { category: GraphNodeCategory; label: string }[] = [
  { category: "document", label: "Documents" },
  { category: "entity", label: "Entities" },
  { category: "concept", label: "Concepts" },
  { category: "general", label: "General" },
];

function normalizeLabel(label: string) {
  return label.trim().toLowerCase();
}

/** Capitalized proper nouns or acronyms (domain-agnostic). */
function isProperNounToken(word: string) {
  if (!word) return false;
  if (/^[A-Z]{2,}$/.test(word)) return true;
  if (/^[A-Z][a-z]+(?:[''][s])?$/.test(word)) return true;
  if (/^[A-Z][a-zA-Z0-9&.-]*$/.test(word)) return true;
  return false;
}

function labelSegments(label: string) {
  return label
    .trim()
    .split(/[\s/–—-]+/)
    .filter(Boolean);
}

export function classifyGraphNode(
  node: GraphNodeInput,
  documentTitles: Set<string>,
): GraphNodeCategory {
  if (node.kind === "document") return "document";

  const raw = node.label.trim();
  if (!raw) return "general";

  if (documentTitles.has(normalizeLabel(raw))) return "document";

  const segments = labelSegments(raw);

  if (segments.length >= 2) return "concept";

  if (segments.length === 1) {
    return isProperNounToken(segments[0]) ? "entity" : "general";
  }

  return "general";
}

export function nodeSizeFromConnections(connectionCount: number, baseSize = 4) {
  const raw = baseSize + connectionCount * 2;
  return Math.min(20, Math.max(4, raw));
}

/** Map display size (4–20) to Three.js sphere radius. */
export function sphereRadiusFromDisplaySize(displaySize: number) {
  return displaySize / 100;
}

export function shouldAlwaysShowLabel(connectionCount: number) {
  return connectionCount > 3;
}
