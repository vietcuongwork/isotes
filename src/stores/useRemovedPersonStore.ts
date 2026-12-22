import { Member } from "@/types/TExpense";
import { create } from "zustand";

interface RemovedPersonState {
  removed: Member | null;
  epoch: number;
  setRemoved: (member: Member) => void;
  clearRemoved: () => void;
  bumpEpoch: () => void;
}

export const initialState: Pick<RemovedPersonState, "removed" | "epoch"> = {
  removed: null,
  epoch: 0,
};

export const useRemovedPersonStore = create<RemovedPersonState>((set) => ({
  ...initialState,
  setRemoved: (removed) => set({ removed }),
  clearRemoved: () => set({ removed: null }),
  bumpEpoch: () => set((state) => ({ epoch: state.epoch + 1 })),
}));
