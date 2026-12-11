import { Directory, File, Paths } from "expo-file-system";

// The app's photos live in Documents/photos, which the OS keeps with the app's data
function photosDir(): Directory {
  return new Directory(Paths.document, "photos");
}

export function photoUri(fileName: string): string {
  return new File(photosDir(), fileName).uri;
}

// Copies a picked photo into the photos folder, making the folder on first use
export async function copyIntoPhotos(
  sourceUri: string,
  fileName: string,
): Promise<void> {
  const dir = photosDir();
  if (!dir.exists) dir.create({ idempotent: true });
  await new File(sourceUri).copy(new File(dir, fileName));
}

// A file that won't delete is logged in dev and skipped: the launch sweep gets it later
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

export function listPhotoFiles(): string[] {
  const dir = photosDir();
  if (!dir.exists) return [];
  return dir
    .list()
    .filter((entry): entry is File => entry instanceof File)
    .map((file) => file.name);
}
