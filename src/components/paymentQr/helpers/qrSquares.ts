export interface QrSquare {
  x: number;
  y: number;
  side: number;
}

// One square per dark module. side is a whole number so neighbours share
// edges with no seam; the leftover is split as an even margin. quiet adds
// blank modules around the code (the PNG uses 4).
export function qrSquares(args: {
  grid: boolean[][];
  size: number;
  quiet?: number;
}): QrSquare[] {
  const { grid, size, quiet = 0 } = args;
  const count = grid.length + quiet * 2;
  const side = Math.floor(size / count);
  const offset = Math.floor((size - side * count) / 2) + quiet * side;
  return grid.flatMap((cells, row) =>
    cells.flatMap((dark, col) =>
      dark ? [{ x: offset + col * side, y: offset + row * side, side }] : [],
    ),
  );
}
