export interface SheetGeometry {
  preferredHeight: number;
  room: number;
  safeBottom: number;
  minAboveKeyboard: number;
}

export const MIN_VISIBLE_SCROLL = 96;

export function surfaceHeightAt(inset: number, g: SheetGeometry): number {
  const resting = Math.min(g.preferredHeight, g.room);
  const needed = inset > 0 ? inset + g.minAboveKeyboard : 0;
  return Math.max(0, Math.min(g.room, Math.max(resting, needed)));
}

export function raiseAt(inset: number, g: SheetGeometry): number {
  return Math.max(
    0,
    surfaceHeightAt(inset, g) - Math.min(g.preferredHeight, g.room),
  );
}

export function coveredAt(inset: number, g: SheetGeometry): number {
  return Math.max(inset, g.safeBottom);
}

export function viewportDelta(
  from: number,
  to: number,
  g: SheetGeometry,
): number {
  const visible = (inset: number) =>
    surfaceHeightAt(inset, g) - coveredAt(inset, g);
  return visible(to) - visible(from);
}

export interface Segment {
  from: number;
  to: number;
  raise: [number, number];
}

export function segmentValue(seg: Segment, inset: number): number {
  const [start, end] = seg.raise;
  if (seg.to === seg.from) return end;
  const t = Math.min(1, Math.max(0, (inset - seg.from) / (seg.to - seg.from)));
  return start + (end - start) * t;
}

export function nextSegment(
  prev: Segment | null,
  from: number,
  to: number,
  g: SheetGeometry,
  hold = false,
): Segment {
  const raise0 = prev ? segmentValue(prev, from) : raiseAt(from, g);
  return { from, to, raise: [raise0, hold ? raise0 : raiseAt(to, g)] };
}

export interface ScrollSession {
  baseline: number;
  auto: boolean;
  manual: boolean;
}

export function restoreOffset(
  session: ScrollSession,
  current: number,
  end: number,
): number {
  const preferred =
    session.auto && !session.manual ? session.baseline : current;
  return Math.min(Math.max(0, end), Math.max(0, preferred));
}

export interface RevealInput {
  fieldY: number;
  fieldHeight: number;
  scrollY: number;
  viewportHeight: number;
  contentHeight: number;
  margin: number;
}

export function revealOffset({
  fieldY,
  fieldHeight,
  scrollY,
  viewportHeight,
  contentHeight,
  margin,
}: RevealInput): number | null {
  if (viewportHeight <= 0) return null;
  const top = fieldY - margin;
  const bottom = fieldY + fieldHeight + margin;

  let wanted: number;
  if (bottom - top > viewportHeight || top < scrollY) wanted = top;
  else if (bottom > scrollY + viewportHeight) wanted = bottom - viewportHeight;
  else return null;

  const max = Math.max(0, contentHeight - viewportHeight);
  const clamped = Math.min(max, Math.max(0, wanted));
  return Math.abs(clamped - scrollY) < 1 ? null : clamped;
}

export const DISMISS = {
  flickVelocity: 1,
  distanceRatio: 0.3,
  maxDistance: 150,
  unmeasuredDistance: 150,
  overscrollDistance: 90,
  overscrollVelocity: -1.6,
};

export function shouldDismissDrag(
  dy: number,
  vy: number,
  sheetHeight: number,
): boolean {
  if (dy <= 0) return false;
  if (vy >= DISMISS.flickVelocity) return true;
  const threshold =
    sheetHeight > 0
      ? Math.min(DISMISS.maxDistance, sheetHeight * DISMISS.distanceRatio)
      : DISMISS.unmeasuredDistance;
  return dy >= threshold;
}

export function shouldDismissOverscroll(
  offsetY: number,
  velocityY: number,
): boolean {
  if (offsetY >= 0) return false;
  return (
    -offsetY >= DISMISS.overscrollDistance ||
    velocityY <= DISMISS.overscrollVelocity
  );
}

export function transitionProgress(
  inset: number,
  from: number,
  to: number,
): number {
  if (to === from) return 1;
  return Math.min(1, Math.max(0, (inset - from) / (to - from)));
}

export function followOffset(
  y0: number,
  target: number,
  p0: number,
  p: number,
): number {
  if (p0 >= 1) return target;
  const t = Math.min(1, Math.max(0, (p - p0) / (1 - p0)));
  return y0 + (target - y0) * t;
}

export const TAP_SLOP = 10;

export interface Tap {
  moved: number;
  scrolled: boolean;
  persistAlways: boolean;
  hasFocus: boolean;
  targetTag: number | null;
  focusedTag: number | null;
}

export function tapDismissesKeyboard(t: Tap): boolean {
  if (!t.hasFocus || t.persistAlways || t.scrolled || t.moved > TAP_SLOP)
    return false;
  return t.targetTag !== null && t.targetTag !== t.focusedTag;
}

export type SnapPoint = number | `${number}%`;

export function resolveSnapPoints(
  points: readonly SnapPoint[],
  windowHeight: number,
  room: number,
): number[] {
  const px = points.map((p) =>
    typeof p === "number" ? p : (parseFloat(p) / 100) * windowHeight,
  );
  return [
    ...new Set(px.map((h) => Math.round(Math.min(room, Math.max(0, h))))),
  ].sort((a, b) => a - b);
}

export const SNAP = {
  projectionMs: 200,
  rubberBand: 0.25,
};

export function dragGeometry(
  baseHeight: number,
  dy: number,
  snaps: readonly number[],
): { height: number; translate: number } {
  const min = snaps[0];
  const max = snaps[snaps.length - 1];
  const wanted = baseHeight - dy;
  if (wanted > max)
    return { height: max + (wanted - max) * SNAP.rubberBand, translate: 0 };
  if (wanted < min) return { height: min, translate: min - wanted };
  return { height: wanted, translate: 0 };
}

export function chooseSnap(
  height: number,
  velocity: number,
  snaps: readonly number[],
): number | "close" {
  const projected = height - velocity * SNAP.projectionMs;
  const min = snaps[0];
  if (shouldDismissDrag(min - height, velocity, min) && projected < min)
    return "close";
  let best = 0;
  snaps.forEach((s, i) => {
    if (Math.abs(s - projected) < Math.abs(snaps[best] - projected)) best = i;
  });
  return best;
}
