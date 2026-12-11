import { create } from "qrcode"; // pure JS, so Metro bundles it with no native module

// M holds up to 2331 bytes and L up to 2953, so a dense code read from a photo
// that M can't hold drops to L instead of throwing in the render
const MAX_M_BYTES = 2331;

// Dark modules as true, row by row; error correction M, the package default
export function qrGrid(text: string): boolean[][] {
  const tooLongForM = new TextEncoder().encode(text).length > MAX_M_BYTES;
  const { modules } = create(text, {
    errorCorrectionLevel: tooLongForM ? "L" : "M",
  });
  return Array.from({ length: modules.size }, (_, row) =>
    Array.from({ length: modules.size }, (_, col) =>
      Boolean(modules.get(row, col)),
    ),
  );
}
