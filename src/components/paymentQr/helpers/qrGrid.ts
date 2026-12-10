import { create } from "qrcode"; // bundles in Metro (T4)

// Dark modules as true, row by row; error correction M, the package default
export function qrGrid(text: string): boolean[][] {
  const { modules } = create(text, { errorCorrectionLevel: "M" });
  return Array.from({ length: modules.size }, (_, row) =>
    Array.from({ length: modules.size }, (_, col) =>
      Boolean(modules.get(row, col)),
    ),
  );
}
