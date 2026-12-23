import { Easing } from "react-native";

export const KEYBOARD_EASING = Easing.bezier(0.38, 0.7, 0.125, 1);

export const PAD_DURATION_MS = 250;

export const SHEET_OPEN = { duration: 320, easing: Easing.out(Easing.cubic) };
export const SHEET_CLOSE = { duration: 220, easing: Easing.in(Easing.cubic) };
export const SHEET_FADE = { duration: 200, easing: Easing.inOut(Easing.quad) };

export const RENDER_LATENCY_MS = 20;

export const HANDOFF_PT = 12;
export const PAD_RELEASE_AT = 0.15;

export function leadIn(
  easing: (t: number) => number,
  lead: number,
): { start: number; easing: (u: number) => number } {
  const l = Math.min(0.9, Math.max(0, lead));
  const start = easing(l);
  if (start >= 1) return { start: 1, easing: () => 1 };
  return {
    start,
    easing: (u: number) => (easing(l + u * (1 - l)) - start) / (1 - start),
  };
}
