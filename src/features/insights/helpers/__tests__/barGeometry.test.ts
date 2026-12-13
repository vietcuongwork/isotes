import { barGeometry } from "@/features/insights/helpers/barGeometry";

describe("barGeometry", () => {
  it("holds a tiny day at 4 pt with half-height corners", () => {
    // €3 next to €219.40 is 1.3 pt of 96 if drawn to scale
    expect(barGeometry({ ratio: 3 / 219.4, chartHeight: 96 })).toEqual({
      height: 4,
      topRadius: 2,
      bottomRadius: 2,
    });
  });

  it("draws the biggest day the full height with 8 and 4 corners", () => {
    expect(barGeometry({ ratio: 1, chartHeight: 96 })).toEqual({
      height: 96,
      topRadius: 8,
      bottomRadius: 4,
    });
  });

  it("keeps 8 and 4 corners at exactly 12 pt", () => {
    expect(barGeometry({ ratio: 0.125, chartHeight: 96 })).toEqual({
      height: 12,
      topRadius: 8,
      bottomRadius: 4,
    });
  });

  it("halves the corners just under 12 pt", () => {
    expect(barGeometry({ ratio: 0.1, chartHeight: 100 })).toEqual({
      height: 10,
      topRadius: 5,
      bottomRadius: 5,
    });
  });

  it("scales with the chart height and keeps the 4 pt minimum", () => {
    expect(barGeometry({ ratio: 0.5, chartHeight: 60 }).height).toBe(30);
    expect(barGeometry({ ratio: 0.01, chartHeight: 60 }).height).toBe(4);
  });

  it("draws nothing for a day with no spending", () => {
    expect(barGeometry({ ratio: 0, chartHeight: 96 })).toEqual({
      height: 0,
      topRadius: 0,
      bottomRadius: 0,
    });
  });
});
