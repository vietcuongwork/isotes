import { removeExpensePhoto } from "@/db/expensePhotos";
import { deletePhotoFiles } from "@/domain/photoFiles";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import { useRef, useState } from "react";

// Which photo the full-screen preview shows, and Remove with its confirmation
export default function usePhotoPreview(photos: ExpensePhoto[]) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<ExpensePhoto | null>(null);
  // A second tap on Remove does nothing while one runs
  const removingRef = useRef(false);

  const open = (index: number) => setOpenIndex(index);
  const close = () => setOpenIndex(null);
  const askRemove = (photo: ExpensePhoto) => setConfirming(photo);
  const cancelRemove = () => setConfirming(null);

  const confirmRemove = async () => {
    if (!confirming || removingRef.current) return;
    removingRef.current = true;
    try {
      const result = await removeExpensePhoto(confirming.id);
      // The file goes after the row's transaction commits
      if (result.kind === "removed") deletePhotoFiles([result.fileName]);
      const remaining = photos.length - 1;
      const removedAt = photos.findIndex((p) => p.id === confirming.id);
      setConfirming(null);
      setOpenIndex(
        remaining <= 0 ? null : Math.min(Math.max(removedAt, 0), remaining - 1),
      );
    } catch (error) {
      if (__DEV__) console.warn("[photos] remove failed", error);
      setConfirming(null);
    } finally {
      removingRef.current = false;
    }
  };

  return {
    openIndex,
    confirming,
    open,
    close,
    askRemove,
    cancelRemove,
    confirmRemove,
  };
}
