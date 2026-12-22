type Measure = (text: string, size: number) => number;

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
