/** Normalize confidence to 0–1 whether stored as 0.8 or 80. */
export function normalizeConfidence(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0.5;
  if (n <= 1) return Math.max(0, Math.min(1, n));
  return Math.max(0, Math.min(1, n / 100));
}

export function formatConfidencePercent(value: unknown): number {
  return Math.round(normalizeConfidence(value) * 100);
}
