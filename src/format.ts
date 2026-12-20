export function formatUsd(value: number): string {
  if (value >= 1) return `$${value.toFixed(2)}`;
  return `$${Number(value.toFixed(4))}`;
}
