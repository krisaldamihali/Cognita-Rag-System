const TH_CLASS =
  "border border-border/50 px-3 py-2 text-xs sm:text-sm font-semibold bg-foreground/[0.07] text-left align-top whitespace-nowrap";
const TD_CLASS =
  "border border-border/50 px-3 py-2 text-xs sm:text-sm text-left align-top";
const TABLE_WRAP =
  "overflow-x-auto my-3 rounded-xl ring-1 ring-foreground/10 bg-foreground/[0.02]";
const TABLE_CLASS = "border-collapse w-full min-w-[280px]";

const PIPE_ROW_RE = /^\|(.+)\|$/;

function isPipeSeparatorRow(inner: string): boolean {
  const cells = inner.split("|").map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^[\s\-:]+$/.test(c));
}

function isTabSeparatorLine(line: string): boolean {
  return line
    .split("\t")
    .every((cell) => /^[\s\-:]+$/.test(cell.trim()));
}

function buildTableHtml(headerCells: string[], bodyRows: string[][]): string {
  const headerHtml = headerCells
    .map((cell) => `<th class="${TH_CLASS}">${cell}</th>`)
    .join("");
  const bodyHtml = bodyRows
    .map(
      (row) =>
        `<tr class="even:bg-foreground/[0.03]">${row
          .map((cell) => `<td class="${TD_CLASS}">${cell}</td>`)
          .join("")}</tr>`,
    )
    .join("");
  return `<div class="${TABLE_WRAP}"><table class="${TABLE_CLASS}"><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
}

function normalizeTableRows(headerCells: string[], bodyRows: string[][]): string[][] {
  const cols = headerCells.length;
  return bodyRows.map((row) => {
    const normalized = [...row];
    while (normalized.length < cols) normalized.push("—");
    return normalized.slice(0, cols);
  });
}

function parsePipeTable(tableLines: string[]): string | null {
  const dataRows = tableLines
    .map((line) => line.match(PIPE_ROW_RE)?.[1])
    .filter((inner): inner is string => !!inner && !isPipeSeparatorRow(inner))
    .map(splitTableCells)
    .filter((cells) => !isEmptyTableRow(cells));
  if (dataRows.length === 0) return null;

  const [headerCells, ...bodyRows] = dataRows;
  if (headerCells.length < 2) return null;

  const normalizedBody = normalizeTableRows(headerCells, bodyRows);
  return buildTableHtml(headerCells, normalizedBody);
}

function parseTabTable(tableLines: string[]): string | null {
  const rows = tableLines
    .filter((line) => line.trim() && !isTabSeparatorLine(line))
    .map((line) => line.split("\t").map((c) => c.trim()));
  if (rows.length === 0) return null;

  const [headerCells, ...bodyRows] = rows;
  return buildTableHtml(headerCells, bodyRows);
}

function applyInlineFormatting(chunk: string): string {
  return chunk
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/_(.*?)_/g, "<em>$1</em>");
}

function applyBlockFormatting(chunk: string): string {
  return chunk
    .replace(/^# (.*?)$/gm, '<h1 class="text-lg font-semibold mt-4 mb-2">$1</h1>')
    .replace(/^## (.*?)$/gm, '<h2 class="text-base font-semibold mt-3 mb-1">$1</h2>')
    .replace(/^### (.*?)$/gm, '<h3 class="text-sm font-semibold mt-2 mb-1">$1</h3>')
    .replace(/^[-*] (.*?)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/^(\d+)\. (.*?)$/gm, '<li class="ml-4 list-decimal">$2</li>')
    .replace(/```[\s\S]*?```/g, (block) => {
      const inner = block.replace(/^```\w*\n?/, "").replace(/```$/, "");
      return `<pre class="my-2 overflow-x-auto rounded-xl bg-foreground/[0.06] p-3 text-xs"><code>${inner.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</code></pre>`;
    })
    .replace(/\n/g, "<br/>");
}

function isTabTableLine(line: string): boolean {
  return line.includes("\t") && !PIPE_ROW_RE.test(line);
}

/** Strip decorative markdown noise before render (brainstorm, reports, comparisons). */
export function cleanBrainstormMarkdown(content: string): string {
  return content
    .replace(/^\s*(\*{3,}|-{3,}|_{3,})\s*$/gm, "")
    .replace(/^\s*[-|:]+\s*$/gm, "")
    .replace(/^\s*\|[\s|:-]*\|\s*$/gm, "")
    .replace(/ #\s*$/gm, "")
    .replace(/^\s*\*\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitTableCells(inner: string): string[] {
  const cells = inner.split("|").map((c) => c.trim());
  while (cells.length && cells[0] === "") cells.shift();
  while (cells.length && cells[cells.length - 1] === "") cells.pop();
  return cells;
}

function isEmptyTableRow(cells: string[]): boolean {
  return cells.length === 0 || cells.every((c) => !c || /^[\s\-:]+$/.test(c));
}

/** Lightweight markdown → HTML for chat and image analysis (headings, lists, tables, emphasis). */
export function markdownToHtml(content: string): string {
  const processed = applyInlineFormatting(cleanBrainstormMarkdown(content));
  const lines = processed.split("\n");
  const parts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (PIPE_ROW_RE.test(line)) {
      const tableLines: string[] = [];
      while (i < lines.length && PIPE_ROW_RE.test(lines[i])) {
        tableLines.push(lines[i]);
        i += 1;
      }
      const tableHtml = parsePipeTable(tableLines);
      if (tableHtml) parts.push(tableHtml);
      continue;
    }

    if (
      isTabTableLine(line) &&
      (isTabSeparatorLine(lines[i + 1] ?? "") ||
        isTabTableLine(lines[i + 1] ?? "") ||
        (line.split("\t").length >= 2 && lines[i + 1]?.includes("\t")))
    ) {
      const tableLines: string[] = [];
      while (i < lines.length && isTabTableLine(lines[i])) {
        tableLines.push(lines[i]);
        i += 1;
      }
      const tableHtml = parseTabTable(tableLines);
      if (tableHtml) parts.push(tableHtml);
      continue;
    }

    const nonTableLines: string[] = [];
    while (
      i < lines.length &&
      !PIPE_ROW_RE.test(lines[i]) &&
      !(
        isTabTableLine(lines[i]) &&
        (isTabSeparatorLine(lines[i + 1] ?? "") || isTabTableLine(lines[i + 1] ?? ""))
      )
    ) {
      nonTableLines.push(lines[i]);
      i += 1;
    }
    if (nonTableLines.length > 0) {
      parts.push(applyBlockFormatting(nonTableLines.join("\n")));
    }
  }

  return parts.join("");
}
