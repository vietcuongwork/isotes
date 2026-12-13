// NOTE - no token for these: a chart's minimum bar, and the bar's corners (8 top, 4 bottom)
// A day with spending is never shorter than this, so it stays visible (spec Q3)
const MIN_BAR_HEIGHT = 4;
const TOP_RADIUS = 8;
const BOTTOM_RADIUS = 4;

// A bar's size for any chart height, from the day's total ÷ the biggest day's
export function barGeometry({
  ratio,
  chartHeight,
}: {
  ratio: number;
  chartHeight: number;
}): { height: number; topRadius: number; bottomRadius: number } {
  if (ratio <= 0) return { height: 0, topRadius: 0, bottomRadius: 0 };
  const height = Math.max(ratio * chartHeight, MIN_BAR_HEIGHT);
  // Too short for both corners, so each takes half the height
  if (height < TOP_RADIUS + BOTTOM_RADIUS) {
    return { height, topRadius: height / 2, bottomRadius: height / 2 };
  }
  return { height, topRadius: TOP_RADIUS, bottomRadius: BOTTOM_RADIUS };
}
