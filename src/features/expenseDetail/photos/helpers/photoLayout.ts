// Same limit as MAX_PHOTOS_PER_EXPENSE in src/db/expensePhotos.ts, which this
// helper can't import: that file opens the database on load
const MAX_PHOTOS_PER_EXPENSE = 3;

export interface FanCard {
  x: number;
  rotate: number;
  z: number;
}

// Offsets, tilts and paint order from the Main board's FAN table, for 1, 2 and 3 cards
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

// Space above the cards, the header, and the fan box (spec Design gaps)
const FAN_TOP = 24;
const HEADER_HEIGHT = 44;
export const FAN_BOX_HEIGHT = 232;
const MIN_FAN_SCALE = 0.75;

// How many cards can still be added, and the header text. The `micro` text
// role sets the uppercase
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

// Each card's sideways offset (scaled), tilt and paint order
export function getFanLayout(count: number, scale = 1): FanCard[] {
  if (count <= 0) return [];
  const layout = FAN[Math.min(count, 3) - 1] ?? [];
  return layout.map((card) => ({ ...card, x: card.x * scale }));
}

// The scale that fits the fan in the room left on the page, or null when it
// would need less than 0.75
export function getFanScale(room: number): number | null {
  if (room >= FAN_TOP + HEADER_HEIGHT + FAN_BOX_HEIGHT) return 1;
  const scale = (room - (FAN_TOP + HEADER_HEIGHT)) / FAN_BOX_HEIGHT;
  return scale >= MIN_FAN_SCALE ? scale : null;
}

// What Take photo does next: launch the camera, ask iOS for access, or send the
// user to Settings, because iOS asks only once
export function getCameraStep(permission: {
  granted: boolean;
  canAskAgain: boolean;
}): "launch" | "ask" | "settings" {
  if (permission.granted) return "launch";
  return permission.canAskAgain ? "ask" : "settings";
}
