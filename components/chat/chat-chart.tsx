"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartPayload } from "@/lib/chart-from-answer";

const PASTEL_COLORS = ["#C4B5FD", "#BAE6FD", "#BBF7D0", "#FEF08A", "#FBCFE8", "#FED7AA"];

type ChatChartProps = {
  chart: ChartPayload;
};

function formatTooltipValue(value: number) {
  if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

export function ChatChart({ chart }: ChatChartProps) {
  if (!chart.has_chart || !chart.labels?.length || !chart.datasets?.length || !chart.chart_type) {
    return null;
  }

  const title = chart.chart_title ?? "Chart";

  if (chart.chart_type === "pie") {
    const series = chart.datasets[0];
    const pieData = chart.labels.map((label, index) => ({
      name: label,
      value: series.data[index] ?? 0,
    }));

    return (
      <div className="mt-4 rounded-2xl border border-border/60 bg-surface/40 p-4">
        <p className="mb-3 text-sm font-medium text-foreground/85">{title}</p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={96}
                innerRadius={42}
                paddingAngle={2}
                label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}
              >
                {pieData.map((_, index) => (
                  <Cell key={`slice-${index}`} fill={PASTEL_COLORS[index % PASTEL_COLORS.length]} stroke="#fff" strokeWidth={1} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatTooltipValue(Number(value))} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  const rows = chart.labels.map((label, index) => {
    const row: Record<string, string | number> = { label };
    chart.datasets!.forEach((dataset) => {
      row[dataset.label] = dataset.data[index] ?? 0;
    });
    return row;
  });

  const ChartComponent = chart.chart_type === "line" ? LineChart : BarChart;

  return (
    <div className="mt-4 rounded-2xl border border-border/60 bg-surface/40 p-4">
      <p className="mb-3 text-sm font-medium text-foreground/85">{title}</p>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ChartComponent data={rows} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.55)" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={rows.length > 6 ? -24 : 0} textAnchor={rows.length > 6 ? "end" : "middle"} height={rows.length > 6 ? 56 : 32} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={formatTooltipValue} width={56} />
            <Tooltip formatter={(value) => formatTooltipValue(Number(value))} />
            <Legend />
            {chart.datasets.map((dataset, index) => {
              const color = PASTEL_COLORS[index % PASTEL_COLORS.length];
              if (chart.chart_type === "line") {
                return (
                  <Line
                    key={dataset.label}
                    type="monotone"
                    dataKey={dataset.label}
                    stroke={color}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: color }}
                    activeDot={{ r: 5 }}
                  />
                );
              }
              return <Bar key={dataset.label} dataKey={dataset.label} fill={color} radius={[6, 6, 0, 0]} />;
            })}
          </ChartComponent>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
