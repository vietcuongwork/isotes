export type KeyboardOwner = "pad" | "system" | "none";

export function coveredBySystemKeyboard(
  screenHeight: number,
  keyboardTopY: number,
  hostBottomGap = 0,
): number {
  return Math.max(0, Math.round(screenHeight - keyboardTopY - hostBottomGap));
}

export type StepMode = "now" | "animate" | "after" | "keep";
export interface Step {
  to: number;
  mode: StepMode;
}

export interface TransitionPlan {
  system: number;
  padFloor: Step;
  padShown: Step;
  settledInset: number;
}

export function planTransition(
  prev: KeyboardOwner,
  next: KeyboardOwner,
  padHeight: number,
  systemHeight: number,
): TransitionPlan {
  const pad = Math.max(0, Math.round(padHeight));
  const system = next === "system" ? Math.max(0, Math.round(systemHeight)) : 0;
  const keep: Step = { to: prev === "pad" ? pad : 0, mode: "keep" };

  let padFloor: Step = keep;
  let padShown: Step = { to: prev === "pad" ? 1 : 0, mode: "keep" };

  if (next === "pad" && prev !== "pad") {
    padFloor = { to: pad, mode: "animate" };
    padShown = { to: 1, mode: "animate" };
  } else if (next === "pad") {
    padFloor = { to: pad, mode: pad === keep.to ? "keep" : "animate" };
  } else if (prev === "pad") {
    const covered = next === "system" && system >= pad;
    const mode: StepMode = covered ? "after" : "animate";
    padFloor = { to: 0, mode };
    padShown = { to: 0, mode };
  }

  return {
    system,
    padFloor,
    padShown,
    settledInset: Math.max(system, padFloor.to),
  };
}
