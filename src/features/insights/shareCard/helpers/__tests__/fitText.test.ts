import {
  fitText,
  truncate,
} from "@/features/insights/shareCard/helpers/fitText";

const measure = (text: string, size: number) => text.length * size * 0.6;
const SIZES = [48, 44, 40, 36, 32, 28];

describe("fitText", () => {
  it("keeps the first size for a short text", () => {
    expect(
      fitText({ text: "¥1,200", maxWidth: 320, sizes: SIZES, measure }),
    ).toBe(48);
  });

  it("steps down for a wide amount", () => {
    // 12 chars: 48 → 345.6, 44 → 316.8 fits
    expect(
      fitText({ text: "₫245,000,000", maxWidth: 320, sizes: SIZES, measure }),
    ).toBe(44);
  });

  it("returns the last size when nothing fits", () => {
    expect(
      fitText({ text: "9".repeat(40), maxWidth: 320, sizes: SIZES, measure }),
    ).toBe(28);
  });
});

describe("truncate", () => {
  it("leaves a fitting name unchanged", () => {
    expect(truncate({ text: "Kyoto", maxWidth: 212, size: 28, measure })).toBe(
      "Kyoto",
    );
  });

  it("ends a long name in an ellipsis that fits", () => {
    const result = truncate({
      text: "Flow share-kyoto 1234567890",
      maxWidth: 212,
      size: 28,
      measure,
    });
    expect(result.endsWith("…")).toBe(true);
    expect(measure(result, 28)).toBeLessThanOrEqual(212);
    expect(result.length).toBeGreaterThan(1);
  });

  it("never splits a code point", () => {
    const result = truncate({
      text: "😀".repeat(20),
      maxWidth: 100,
      size: 28,
      measure: (t, s) => [...t].length * s * 0.6,
    });
    expect(result).toMatch(/^(😀)+…$/u);
  });
});
