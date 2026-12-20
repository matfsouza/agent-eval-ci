export function formatUsd(value: number): string {
  if (value >= 1) return `$${value.toFixed(2)}`;
  return `$${Number(value.toFixed(4))}`;
}

export function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

/** Percentage points, always signed: "+5", "-40", "0". */
export function formatDelta(delta: number): string {
  const points = Math.round(delta * 100);
  return points > 0 ? `+${points}` : `${points}`;
}

export function formatPValue(p: number): string {
  if (p < 0.001) return "p<0.001";
  if (p < 0.01) return "p<0.01";
  return `p=${p.toFixed(2)}`;
}

export function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${Number((count / 1_000_000).toFixed(1))}M`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}k`;
  return `${count}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1_000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1_000;
  if (seconds < 60) return `${Number(seconds.toFixed(1))}s`;
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}
