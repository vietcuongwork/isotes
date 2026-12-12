import { insertExpensePhoto } from "@/db/expensePhotos";
import { copyIntoPhotos, deletePhotoFiles } from "@/domain/photoFiles";
import { getCameraStep } from "@/features/expenseDetail/photos/helpers/photoLayout";
import { savePickedPhotos } from "@/features/expenseDetail/photos/helpers/savePickedPhotos";
import { randomUUID } from "expo-crypto";
import {
  getCameraPermissionsAsync,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerAsset,
} from "expo-image-picker";
import { useRef, useState } from "react";
import { ActionSheetIOS, Linking } from "react-native";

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
  const [cameraDenied, setCameraDenied] = useState(false);
  // A second tap on the sheet's choices does nothing while a save runs
  const savingRef = useRef(false);

  const save = async (assets: ImagePickerAsset[]) => {
    const result = await savePickedPhotos({
      expenseId,
      assets,
      deps,
      onStart: (id) => setPendingIds((ids) => [...ids, id]),
      onSettle: (id) => setPendingIds((ids) => ids.filter((p) => p !== id)),
    });
    if (result.failed > 0) setFailed(true);
  };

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
      await save(picked.assets);
    } catch (error) {
      if (__DEV__) console.warn("[photos] library pick failed", error);
      setFailed(true);
    } finally {
      savingRef.current = false;
    }
  };

  const takePhoto = async () => {
    if (savingRef.current || free <= 0) return;
    savingRef.current = true;
    try {
      const permission = await getCameraPermissionsAsync();
      const step = getCameraStep(permission);
      if (step === "settings") {
        setCameraDenied(true);
        return;
      }
      if (step === "ask") {
        // iOS asks once. A no leaves the page as it was
        const asked = await requestCameraPermissionsAsync();
        if (!asked.granted) return;
      }
      const shot = await launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.7,
      });
      if (shot.canceled) return;
      await save(shot.assets);
    } catch (error) {
      // The simulator has no camera, so the launch throws there
      if (__DEV__) console.warn("[photos] camera failed", error);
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
        if (index === 0) void takePhoto();
        if (index === 1) void pickFromLibrary();
      },
    );
  };

  const closeFailure = () => setFailed(false);
  const retry = () => {
    setFailed(false);
    add();
  };

  const closeCameraDenied = () => setCameraDenied(false);
  const openSettings = () => {
    setCameraDenied(false);
    Linking.openSettings().catch((error) => {
      if (__DEV__) console.warn("[photos] could not open Settings", error);
    });
  };

  return {
    add,
    pendingIds,
    failed,
    closeFailure,
    retry,
    cameraDenied,
    closeCameraDenied,
    openSettings,
  };
}
