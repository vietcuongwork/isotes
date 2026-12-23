import { create } from "qrcode";

const MAX_M_BYTES = 2331;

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
