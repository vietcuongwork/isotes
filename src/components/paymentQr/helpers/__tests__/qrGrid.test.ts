import { create } from "qrcode";

import { qrGrid } from "../qrGrid";

describe("qrGrid", () => {
  const grid = qrGrid("hello");

  it("gives a square grid of the version's size", () => {
    expect(grid).toHaveLength(21);
    expect(grid.every((row) => row.length === 21)).toBe(true);
  });

  it("marks the top-left finder pattern", () => {
    for (const [row, col] of [
      [0, 0],
      [0, 6],
      [6, 0],
      [3, 3],
    ]) {
      expect(grid[row][col]).toBe(true);
    }
    expect(grid[1][1]).toBe(false);
    expect(grid[5][5]).toBe(false);
  });

  it("matches every module qrcode produces", () => {
    const { size, data } = create("hello").modules;

    expect(grid).toEqual(
      Array.from({ length: size }, (_, row) =>
        Array.from({ length: size }, (_, col) => data[row * size + col] === 1),
      ),
    );
  });

  it("drops to level L for text too long for level M", () => {
    const long = "x".repeat(2400); // over M's 2331 bytes, under L's 2953

    expect(qrGrid(long)).toHaveLength(
      create(long, { errorCorrectionLevel: "L" }).modules.size,
    );
  });
});
