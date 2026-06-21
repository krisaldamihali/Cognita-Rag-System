/** Plain-text formatting for saved interest cards (strip markdown). */

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/`{1,3}[^`]*`{1,3}/g, " ")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/_(.*?)_/g, "$1")
    .replace(/\[(\d+)\]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  return /^[\|\s\-:]+$/.test(trimmed);
}

export function formatInterestTitle(title: string, excerpt = ""): string {
  const source = (
    title.trim().split("\n")[0]
    || excerpt.split("\n").find((line) => line.trim())
    || ""
  )
    .replace(/^#+\s*/, "")
    .trim();
  return stripInlineMarkdown(source);
}

export function formatInterestPreview(text: string, maxChars = 120): string {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !isTableSeparatorLine(line));

  const plain = stripInlineMarkdown(
    lines
      .map((line) =>
        line
          .replace(/^#+\s*/, "")
          .replace(/^[-*+]\s+/, "")
          .replace(/^\d+\.\s+/, "")
          .replace(/^\|(.+)\|$/, (_match, inner: string) =>
            inner.split("|").map((cell: string) => cell.trim()).filter(Boolean).join(", "),
          ),
      )
      .join(" "),
  );

  if (plain.length <= maxChars) return plain;
  const truncated = plain.slice(0, maxChars);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${(lastSpace > 80 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
}
