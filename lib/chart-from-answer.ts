export type ChartDataset = {
  label: string;
  data: number[];
};

export type ChartPayload = {
  has_chart: boolean;
  chart_type?: "bar" | "line" | "pie";
  chart_title?: string;
  labels?: string[];
  datasets?: ChartDataset[];
};

export type ParsedAnswer = {
  text: string;
  chart: ChartPayload | null;
};

function normalizeChartPayload(raw: unknown): ChartPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.has_chart === false) return null;
  if (obj.has_chart !== true) return null;

  const chartType = obj.chart_type;
  if (chartType !== "bar" && chartType !== "line" && chartType !== "pie") return null;

  const labels = Array.isArray(obj.labels)
    ? obj.labels.map((label) => String(label).trim()).filter(Boolean)
    : [];
  const datasets = Array.isArray(obj.datasets)
    ? obj.datasets
        .map((entry) => {
          if (!entry || typeof entry !== "object") return null;
          const dataset = entry as Record<string, unknown>;
          const label = String(dataset.label ?? "Value").trim() || "Value";
          const data = Array.isArray(dataset.data)
            ? dataset.data.map((value) => Number(value)).filter((value) => Number.isFinite(value))
            : [];
          if (!data.length) return null;
          return { label, data };
        })
        .filter((entry): entry is ChartDataset => Boolean(entry))
    : [];

  if (!labels.length || !datasets.length) return null;
  const aligned = datasets.every((dataset) => dataset.data.length === labels.length);
  if (!aligned) return null;

  return {
    has_chart: true,
    chart_type: chartType,
    chart_title: String(obj.chart_title ?? "Chart").trim() || "Chart",
    labels,
    datasets,
  };
}

function tryParseJson(raw: string): ChartPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const attempts = [trimmed, trimmed.replace(/'/g, '"')];
  for (const candidate of attempts) {
    try {
      return normalizeChartPayload(JSON.parse(candidate));
    } catch {
      // continue
    }
  }
  return null;
}

function extractFencedJson(content: string): { json: string; start: number; end: number } | null {
  const fencePattern = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null = null;
  let last: { json: string; start: number; end: number } | null = null;

  while ((match = fencePattern.exec(content)) !== null) {
    const body = match[1]?.trim() ?? "";
    if (body.includes("has_chart")) {
      last = { json: body, start: match.index, end: match.index + match[0].length };
    }
  }
  return last;
}

function extractTrailingJson(content: string): { json: string; start: number; end: number } | null {
  const objectPattern = /\{[\s\S]*"has_chart"[\s\S]*\}\s*$/;
  const match = content.match(objectPattern);
  if (!match || match.index === undefined) return null;
  return { json: match[0].trim(), start: match.index, end: match.index + match[0].length };
}

function inferChartTypeFromText(text: string): "bar" | "line" | "pie" {
  const normalized = text.toLowerCase();
  if (normalized.includes("pie chart") || normalized.includes(" pie ")) return "pie";
  if (normalized.includes("line chart") || normalized.includes("plot") || normalized.includes("quarterly")) return "line";
  if (normalized.includes("bar chart")) return "bar";
  return "bar";
}

function parseNumber(raw: string, unit?: string) {
  const value = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(value)) return null;
  if (unit && /billion|^b$/i.test(unit)) return value * 1000;
  return value;
}

function extractChartFromBulletText(content: string): ChartPayload | null {
  const pattern =
    /(?:^|[\n\r*•-]\s*)(Q[1-4][-\s]?20\d{2}|20\d{2}[\s-]?Q[1-4]|Q[1-4]\s+FY\s?\d{2,4})\s*[:=\-]?\s*\$?\s*([\d,]+(?:\.\d+)?)\s*(million|billion|m|b)?/gi;

  const labels: string[] = [];
  const values: number[] = [];
  const seen = new Set<string>();

  for (const match of content.matchAll(pattern)) {
    const label = match[1].toUpperCase().replace(/\s+/g, "-");
    if (seen.has(label)) continue;
    const parsed = parseNumber(match[2], match[3]);
    if (parsed === null) continue;
    seen.add(label);
    labels.push(label);
    values.push(parsed);
  }

  if (labels.length < 2) return null;

  const metricMatch = content.match(/\b(revenue|sales|net sales|income|earnings|profit)\b/i);
  const metric = metricMatch ? metricMatch[1].replace(/\b\w/g, (c) => c.toUpperCase()) : "Value";
  const chartType = inferChartTypeFromText(content);

  return {
    has_chart: true,
    chart_type: chartType,
    chart_title: chartType === "line" ? `${metric} Trend by Quarter` : `${metric} by Quarter`,
    labels,
    datasets: [{ label: metric, data: values }],
  };
}

export function parseAnswerWithChart(content: string): ParsedAnswer {
  const fenced = extractFencedJson(content);
  if (fenced) {
    const chart = tryParseJson(fenced.json);
    const text = (content.slice(0, fenced.start) + content.slice(fenced.end)).trim();
    if (chart?.has_chart) return { text, chart };
    const fallback = extractChartFromBulletText(text);
    return { text, chart: fallback };
  }

  const trailing = extractTrailingJson(content);
  if (trailing) {
    const chart = tryParseJson(trailing.json);
    const text = content.slice(0, trailing.start).trim();
    if (chart?.has_chart) return { text, chart };
    const fallback = extractChartFromBulletText(text);
    return { text, chart: fallback };
  }

  const fallback = extractChartFromBulletText(content);
  if (fallback) {
    return { text: content, chart: fallback };
  }

  return { text: content, chart: null };
}
