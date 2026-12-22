import { useRemovedPersonStore } from "@/stores/useRemovedPersonStore";
import { useEffect } from "react";

const TOAST_MS = 5000;

export default function useUndoToast() {
  const removed = useRemovedPersonStore((s) => s.removed);
  const clearRemoved = useRemovedPersonStore((s) => s.clearRemoved);
  const bumpEpoch = useRemovedPersonStore((s) => s.bumpEpoch);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(clearRemoved, TOAST_MS);
    return () => clearTimeout(timer);
  }, [removed, clearRemoved]);

  const dismissToast = () => {
    bumpEpoch();
    clearRemoved();
  };

  const takeForUndo = () => {
    const member = useRemovedPersonStore.getState().removed;
    clearRemoved();
    return member;
  };

  useEffect(
    () => () => {
      bumpEpoch();
      clearRemoved();
    },
    [bumpEpoch, clearRemoved],
  );

  return { removed, dismissToast, takeForUndo };
}
