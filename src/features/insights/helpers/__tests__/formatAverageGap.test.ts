import { formatAverageGap } from "@/features/insights/helpers/formatAverageGap";
import { Currency } from "@/types/TCreateTrip";

const EUR: Currency = {
  name: "Euro",
  code: "EUR",
  symbol: "€",
  decimalDigits: 2,
};
const JPY: Currency = {
  name: "Japanese Yen",
  code: "JPY",
  symbol: "¥",
  decimalDigits: 0,
};

describe("formatAverageGap", () => {
  it("reads the amount above average", () => {
    expect(formatAverageGap({ total: 185, average: 100, currency: EUR })).toBe(
      "€85.00 above average",
    );
  });

  it("reads the amount below average", () => {
    expect(formatAverageGap({ total: 15, average: 100, currency: EUR })).toBe(
      "€85.00 below average",
    );
  });

  it("reads right on average when the total equals it", () => {
    expect(formatAverageGap({ total: 100, average: 100, currency: EUR })).toBe(
      "right on average",
    );
  });

  it("reads right on average when the gap rounds to zero", () => {
    expect(
      formatAverageGap({ total: 100.004, average: 100, currency: EUR }),
    ).toBe("right on average");
  });

  it("uses the currency's decimal digits", () => {
    expect(
      formatAverageGap({ total: 48700, average: 46600, currency: JPY }),
    ).toBe("¥2,100 above average");
  });
});
