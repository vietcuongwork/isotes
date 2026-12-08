import { formatCompactAmount } from "@/features/insights/helpers/formatCompactAmount";

describe("formatCompactAmount", () => {
  it("shows an amount under 1,000 as a whole number with no grouping", () => {
    expect(formatCompactAmount(0)).toBe("0");
    expect(formatCompactAmount(210)).toBe("210");
    expect(formatCompactAmount(219.4)).toBe("219");
    expect(formatCompactAmount(999.4)).toBe("999");
  });

  it("moves to k when the whole number reaches 1,000", () => {
    expect(formatCompactAmount(999.6)).toBe("1.0k");
    expect(formatCompactAmount(1000)).toBe("1.0k");
    expect(formatCompactAmount(52300)).toBe("52.3k");
    expect(formatCompactAmount(999949)).toBe("999.9k");
  });

  it("moves to M when the k value rounds to 1000.0", () => {
    expect(formatCompactAmount(999950)).toBe("1.0M");
    expect(formatCompactAmount(4900000)).toBe("4.9M");
  });
});
