import { createContext, useContext } from "react";

export interface SheetApi {
  pullDown: () => void;
  viewportDelta: (from: number, to: number) => number;
  coveredAt: (inset: number) => number;
  reportContentHeight: (height: number) => void;
}

export const SheetContext = createContext<SheetApi | null>(null);

export function useSheet(): SheetApi | null {
  return useContext(SheetContext);
}
