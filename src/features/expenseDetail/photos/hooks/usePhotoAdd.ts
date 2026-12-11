import { insertExpensePhoto } from "@/db/expensePhotos";
import { copyIntoPhotos, deletePhotoFiles } from "@/domain/photoFiles";
import { savePickedPhotos } from "@/features/expenseDetail/photos/helpers/savePickedPhotos";
import { randomUUID } from "expo-crypto";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useRef, useState } from "react";
import { ActionSheetIOS } from "react-native";

const deps = {
  newId: randomUUID,
  copy: copyIntoPhotos,
  insert: insertExpensePhoto,
  remove: deletePhotoFiles,
};

// The add path of the photos block: the action sheet, the library picker, and
// the cards that show a spinner while their copy runs
export default function usePhotoAdd(expenseId: string, free: number) {
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  // A second tap on the sheet's choices does nothing while a save runs
  const savingRef = useRef(false);

  const pickFromLibrary = async () => {
    if (savingRef.current || free <= 0) return;
    savingRef.current = true;
    try {
      const picked = await launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsMultipleSelection: true,
        // Never 0, which means the system maximum
        selectionLimit: free,
        // Pick order is position order
        orderedSelection: true,
        // iCloud-only photos download first (spec Q12)
        shouldDownloadFromNetwork: true,
      });
      if (picked.canceled) return;
      const result = await savePickedPhotos({
        expenseId,
        assets: picked.assets,
        deps,
        onStart: (id) => setPendingIds((ids) => [...ids, id]),
        onSettle: (id) => setPendingIds((ids) => ids.filter((p) => p !== id)),
      });
      if (result.failed > 0) setFailed(true);
    } catch (error) {
      if (__DEV__) console.warn("[photos] library pick failed", error);
      setFailed(true);
    } finally {
      savingRef.current = false;
    }
  };

  const add = () => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ["Take photo", "Choose from library", "Cancel"],
        cancelButtonIndex: 2,
      },
      (index) => {
        // Index 0 is the camera, which Phase 4 wires up
        if (index === 1) void pickFromLibrary();
      },
    );
  };

  const closeFailure = () => setFailed(false);
  const retry = () => {
    setFailed(false);
    add();
  };

  return { add, pendingIds, failed, closeFailure, retry };
}
