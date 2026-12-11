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
