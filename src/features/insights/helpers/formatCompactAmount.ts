function roundToTenths(value: number): number {
  return Math.round(value * 10) / 10;
}

// A bar label with no symbol: "210", "52.3k", "4.9M"
export function formatCompactAmount(amount: number): string {
  if (Math.round(amount) < 1000) return String(Math.round(amount));

  const thousands = roundToTenths(amount / 1000);
  // a k value that rounds to 1000.0 reads as "1.0M", not "1000.0k"
  if (thousands < 1000) return `${thousands.toFixed(1)}k`;

  return `${roundToTenths(amount / 1_000_000).toFixed(1)}M`;
}
