import { insertExpensePhoto } from "@/db/expensePhotos";
import { photoFileName } from "@/domain/photoNames";
import { copyIntoPhotos, deletePhotoFiles } from "@/domain/photoFiles";

interface SavePickedPhotosInput {
  expenseId: string;
  assets: { uri: string; mimeType?: string | null }[];
  deps: {
    newId: () => string;
    copy: typeof copyIntoPhotos;
    insert: typeof insertExpensePhoto;
    remove: typeof deletePhotoFiles;
  };
  onStart?: (id: string) => void;
  onSettle?: (id: string) => void;
}

export async function savePickedPhotos({
  expenseId,
  assets,
  deps,
  onStart,
  onSettle,
}: SavePickedPhotosInput): Promise<{ saved: number; failed: number }> {
  let saved = 0;
  let failed = 0;

  for (const asset of assets) {
    const id = deps.newId();
    const fileName = photoFileName(id, asset.mimeType);
    onStart?.(id);
    try {
      await deps.copy(asset.uri, fileName);
    } catch {
      deps.remove([fileName]);
      failed++;
      onSettle?.(id);
      continue;
    }
    try {
      const result = await deps.insert({ id, expenseId, fileName });
      if (result.kind === "added") {
        saved++;
      } else {
        deps.remove([fileName]);
        failed++;
      }
    } catch {
      deps.remove([fileName]);
      failed++;
    }
    onSettle?.(id);
  }

  return { saved, failed };
}
