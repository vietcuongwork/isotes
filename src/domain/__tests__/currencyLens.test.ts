import { CURRENCY_OPTIONS } from "@/domain/currencies";
import {
  convertToTrip,
  floorToTrip,
  formatRate,
  formatRateValue,
  parseRateInput,
} from "@/domain/currencyLens";
import { Currency } from "@/types/TCreateTrip";

const currency = (code: string): Currency => {
  const found = CURRENCY_OPTIONS.find((c) => c.code === code);
  if (!found) throw new Error(`no currency ${code}`);
  return found;
};

describe("convertToTrip", () => {
  it("converts euros to yen at a whole rate", () => {
    expect(convertToTrip(20, 162, 0)).toBe(3240);
  });

  it("rounds a fractional yen total half up", () => {
    // 12.34 × 162.5 = 2005.25
    expect(convertToTrip(12.34, 162.5, 0)).toBe(2005);
  });

  it("rounds a half cent up despite the float error in 1.005", () => {
    expect(convertToTrip(1.005, 1, 2)).toBe(1.01);
  });

  it("converts a large dong amount at a small rate", () => {
    expect(convertToTrip(50_000_000, 0.005912, 0)).toBe(295_600);
  });

  it("converts one dong at a small rate to 0 yen", () => {
    expect(convertToTrip(1, 0.005912, 0)).toBe(0);
  });
});

describe("floorToTrip", () => {
  it("floors a split share to the trip's minor unit", () => {
    // 12 × 162.5 = 1950, 8.33 × 162.5 = 1353.625
    expect(floorToTrip(12, 162.5, 0)).toBe(1950);
    expect(floorToTrip(8.33, 162.5, 0)).toBe(1353);
  });

  it("keeps a whole result whole despite float noise", () => {
    // 0.29 × 100 is 28.999999999999996 in floats
    expect(floorToTrip(0.29, 100, 0)).toBe(29);
    expect(floorToTrip(1.15, 1, 2)).toBe(1.15);
  });
});

describe("parseRateInput", () => {
  it.each([
    ["162", 162],
    ["25,400", 25_400],
    ["0.005912", 0.005912],
    ["165.5", 165.5],
  ])("reads %s as %d", (text, rate) => {
    expect(parseRateInput(text)).toBe(rate);
  });

  it.each(["", "0", "0.000", "0.0000001", "abc", "1.2.3", "-5"])(
    "rejects %j",
    (text) => {
      expect(parseRateInput(text)).toBeNull();
    },
  );
});

describe("formatRate", () => {
  it.each([
    [162, "EUR", "JPY", "€1 = ¥162.0"],
    [0.1093, "KRW", "JPY", "₩1 = ¥0.1093"],
    [25_400, "USD", "VND", "$1 = ₫25,400"],
    [0.005912, "VND", "JPY", "₫1 = ¥0.005912"],
  ])("prints %d (%s → %s) as %s", (rate, paid, trip, text) => {
    expect(formatRate(rate, currency(paid), currency(trip))).toBe(text);
  });

  it("prints the trip side alone for formatRateValue", () => {
    expect(formatRateValue(165.5, currency("JPY"))).toBe("¥165.5");
  });
});
