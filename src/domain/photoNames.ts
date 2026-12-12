// The picker returns HEIC as HEIC and keeps PNG as PNG (Feat_expense-photos_implementation T3);
// anything else is saved as jpg
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/heic": "heic",
};

export function photoFileName(
  id: string,
  mimeType: string | null | undefined,
): string {
  return `${id}.${(mimeType && EXTENSIONS[mimeType]) || "jpg"}`;
}

// Files in the photos folder that no row names: left by a failed save or a delete that didn't finish
export function getOrphanFileNames(
  files: string[],
  rowNames: string[],
): string[] {
  const named = new Set(rowNames);
  return files.filter((file) => !named.has(file));
}
