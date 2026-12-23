const MIN_BAR_HEIGHT = 4;
const TOP_RADIUS = 8;
const BOTTOM_RADIUS = 4;

export function barGeometry({
  ratio,
  chartHeight,
}: {
  ratio: number;
  chartHeight: number;
}): { height: number; topRadius: number; bottomRadius: number } {
  if (ratio <= 0) return { height: 0, topRadius: 0, bottomRadius: 0 };
  const height = Math.max(ratio * chartHeight, MIN_BAR_HEIGHT);
  if (height < TOP_RADIUS + BOTTOM_RADIUS) {
    return { height, topRadius: height / 2, bottomRadius: height / 2 };
  }
  return { height, topRadius: TOP_RADIUS, bottomRadius: BOTTOM_RADIUS };
}
