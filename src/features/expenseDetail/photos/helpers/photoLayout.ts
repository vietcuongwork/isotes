const MAX_PHOTOS_PER_EXPENSE = 3;

interface FanCard {
  x: number;
  rotate: number;
  z: number;
}

const FAN: readonly [FanCard[], FanCard[], FanCard[]] = [
  [{ x: 0, rotate: 0, z: 1 }],
  [
    { x: -44, rotate: -7, z: 1 },
    { x: 44, rotate: 7, z: 2 },
  ],
  [
    { x: -72, rotate: -9, z: 1 },
    { x: 0, rotate: 0, z: 3 },
    { x: 72, rotate: 9, z: 2 },
  ],
];

const FAN_TOP = 24;
const HEADER_HEIGHT = 44;
export const FAN_BOX_HEIGHT = 232;
const MIN_FAN_SCALE = 0.75;

export function getPhotoSlots(count: number): {
  free: number;
  canAdd: boolean;
  header: string;
} {
  const free = Math.max(0, MAX_PHOTOS_PER_EXPENSE - count);
  return {
    free,
    canAdd: free > 0,
    header: `Photos · ${count} of ${MAX_PHOTOS_PER_EXPENSE}`,
  };
}

export function getFanLayout(count: number, scale = 1): FanCard[] {
  if (count <= 0) return [];
  const layout = FAN[Math.min(count, 3) - 1] ?? [];
  return layout.map((card) => ({ ...card, x: card.x * scale }));
}

export function getFanScale(room: number): number | null {
  if (room >= FAN_TOP + HEADER_HEIGHT + FAN_BOX_HEIGHT) return 1;
  const scale = (room - (FAN_TOP + HEADER_HEIGHT)) / FAN_BOX_HEIGHT;
  return scale >= MIN_FAN_SCALE ? scale : null;
}

export function getCameraStep(permission: {
  granted: boolean;
  canAskAgain: boolean;
}): "launch" | "ask" | "settings" {
  if (permission.granted) return "launch";
  return permission.canAskAgain ? "ask" : "settings";
}
