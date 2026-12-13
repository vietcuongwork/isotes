import { TripCardState } from "@/domain/tripBalance";
import { colors } from "@/themes/color";

/** A trip balance that has something to show; `empty` has no tone */
export type PositionState = Exclude<TripCardState, "empty">;

interface PositionTone {
  tint: string;
  text: string;
  dot: string;
}

// Full class strings, so NativeWind's content scan finds them
export const POSITION_TONE: Record<PositionState, PositionTone> = {
  get: { tint: "bg-get-100", text: "text-get-600", dot: colors.get[600] },
  owe: { tint: "bg-owe-100", text: "text-owe-600", dot: colors.owe[600] },
  square: {
    tint: "bg-shine-100",
    text: "text-shine-700",
    dot: colors.shine[400],
  },
};

export function getPositionLabel(state: PositionState): string {
  switch (state) {
    case "get":
      return "You get back";
    case "owe":
      return "You owe";
    case "square":
      return "All square";
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}
