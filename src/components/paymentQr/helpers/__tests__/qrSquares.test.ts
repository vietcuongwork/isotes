import { qrGrid } from "../qrGrid";
import { qrSquares } from "../qrSquares";

const diagonal = [
  [true, false],
  [false, true],
];

describe("qrSquares", () => {
  it("draws one square per dark module", () => {
    expect(qrSquares({ grid: diagonal, size: 10 })).toEqual([
      { x: 0, y: 0, side: 5 },
      { x: 5, y: 5, side: 5 },
    ]);
  });

  it("keeps the side and the offset whole", () => {
    expect(qrSquares({ grid: diagonal, size: 11 })).toEqual([
      { x: 0, y: 0, side: 5 },
      { x: 5, y: 5, side: 5 },
    ]);
  });

  it("leaves quiet modules around the code", () => {
    expect(qrSquares({ grid: diagonal, size: 40, quiet: 1 })[0]).toEqual({
      x: 10,
      y: 10,
      side: 10,
    });
  });

  it("has as many squares as a real grid has dark cells", () => {
    const grid = qrGrid("hello");

    expect(qrSquares({ grid, size: 210 })).toHaveLength(
      grid.flat().filter(Boolean).length,
    );
  });
});
