import { getAllPhotoFileNames } from "@/db/expensePhotos";
import { Directory, File, Paths } from "expo-file-system";
import { getOrphanFileNames } from "./photoNames";

function photosDir(): Directory {
  return new Directory(Paths.document, "photos");
}

export function photoUri(fileName: string): string {
  return new File(photosDir(), fileName).uri;
}

export async function copyIntoPhotos(
  sourceUri: string,
  fileName: string,
): Promise<void> {
  const dir = photosDir();
  if (!dir.exists) dir.create({ idempotent: true });
  await new File(sourceUri).copy(new File(dir, fileName));
}

export function deletePhotoFiles(fileNames: string[]): void {
  const dir = photosDir();
  for (const fileName of fileNames) {
    try {
      const file = new File(dir, fileName);
      if (file.exists) file.delete();
    } catch (error) {
      if (__DEV__) console.warn("[photos] could not delete", fileName, error);
    }
  }
}

function listPhotoFiles(): string[] {
  const dir = photosDir();
  if (!dir.exists) return [];
  return dir
    .list()
    .filter((entry): entry is File => entry instanceof File)
    .map((file) => file.name);
}

export async function sweepOrphanPhotos(): Promise<void> {
  const orphans = getOrphanFileNames(
    listPhotoFiles(),
    await getAllPhotoFileNames(),
  );
  deletePhotoFiles(orphans);
  if (__DEV__) console.log(`[photos] swept ${orphans.length}`);
}
