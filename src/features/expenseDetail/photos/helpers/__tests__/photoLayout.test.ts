import {
  getCameraStep,
  getFanLayout,
  getFanScale,
  getPhotoSlots,
} from "@/features/expenseDetail/photos/helpers/photoLayout";

describe("getPhotoSlots", () => {
  it.each([
    [0, 3, true, "Photos · 0 of 3"],
    [1, 2, true, "Photos · 1 of 3"],
    [2, 1, true, "Photos · 2 of 3"],
    [3, 0, false, "Photos · 3 of 3"],
    [4, 0, false, "Photos · 4 of 3"],
  ])("count %i", (count, free, canAdd, header) => {
    expect(getPhotoSlots(count)).toEqual({ free, canAdd, header });
  });
});

describe("getFanLayout", () => {
  it("returns nothing for no cards", () => {
    expect(getFanLayout(0)).toEqual([]);
  });

  it("puts one card straight", () => {
    expect(getFanLayout(1)).toEqual([{ x: 0, rotate: 0, z: 1 }]);
  });

  it("tilts two cards outward, the right one on top", () => {
    expect(getFanLayout(2)).toEqual([
      { x: -44, rotate: -7, z: 1 },
      { x: 44, rotate: 7, z: 2 },
    ]);
  });

  it("puts the middle of three on top", () => {
    const fan = getFanLayout(3);
    expect(fan).toEqual([
      { x: -72, rotate: -9, z: 1 },
      { x: 0, rotate: 0, z: 3 },
      { x: 72, rotate: 9, z: 2 },
    ]);
  });

  it("scales the offsets but not the tilts", () => {
    expect(getFanLayout(3, 0.5)).toEqual([
      { x: -36, rotate: -9, z: 1 },
      { x: 0, rotate: 0, z: 3 },
      { x: 36, rotate: 9, z: 2 },
    ]);
  });

  it("uses the three-card layout beyond three", () => {
    expect(getFanLayout(5)).toHaveLength(3);
  });
});

describe("getFanScale", () => {
  it("is 1 when the room fits the full fan", () => {
    expect(getFanScale(300)).toBe(1);
  });

  it("shrinks to fit", () => {
    expect(getFanScale(250)).toBeCloseTo(0.784, 3);
  });

  it("is null below the 0.75 floor", () => {
    expect(getFanScale(200)).toBeNull();
  });
});

describe("getCameraStep", () => {
  it.each([
    [{ granted: true, canAskAgain: true }, "launch"],
    [{ granted: true, canAskAgain: false }, "launch"],
    [{ granted: false, canAskAgain: true }, "ask"],
    [{ granted: false, canAskAgain: false }, "settings"],
  ] as const)("%j goes to %s", (permission, step) => {
    expect(getCameraStep(permission)).toBe(step);
  });
});
