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

export function getOrphanFileNames(
  files: string[],
  rowNames: string[],
): string[] {
  const named = new Set(rowNames);
  return files.filter((file) => !named.has(file));
}
