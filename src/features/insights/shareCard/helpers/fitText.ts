type Measure = (text: string, size: number) => number;

// The first size whose width fits, else the last (smallest) one
export function fitText(args: {
  text: string;
  maxWidth: number;
  sizes: number[];
  measure: Measure;
}): number {
  const { text, maxWidth, sizes, measure } = args;
  const fitting = sizes.find((size) => measure(text, size) <= maxWidth);
  return fitting ?? sizes[sizes.length - 1];
}

// The text, or its longest prefix plus "…" that fits. Cuts by code point, so
// a character outside the basic plane is never split.
export function truncate(args: {
  text: string;
  maxWidth: number;
  size: number;
  measure: Measure;
}): string {
  const { text, maxWidth, size, measure } = args;
  if (measure(text, size) <= maxWidth) return text;
  const points = Array.from(text);
  for (let count = points.length - 1; count > 0; count--) {
    const candidate = `${points.slice(0, count).join("")}…`;
    if (measure(candidate, size) <= maxWidth) return candidate;
  }
  return "…";
}
