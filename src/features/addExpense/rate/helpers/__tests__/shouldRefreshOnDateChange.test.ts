import { RateSource } from "@/types/TExpense";
import { shouldRefreshOnDateChange } from "../shouldRefreshOnDateChange";

const sources: Record<string, RateSource> = {
  fetched: { kind: "fetched", date: "2026-12-07", fetchedAt: 0 },
  cached: { kind: "cached", date: "2026-10-10" },
  trip: { kind: "trip" },
  none: { kind: "none" },
};

describe("shouldRefreshOnDateChange", () => {
  it.each(Object.entries(sources))(
    "refreshes a %s rate on Add",
    (_, rateSource) => {
      expect(
        shouldRefreshOnDateChange({
          isEditing: false,
          hasPaidCurrency: true,
          rateSource,
        }),
      ).toBe(true);
    },
  );

  it("keeps a typed rate on Add", () => {
    expect(
      shouldRefreshOnDateChange({
        isEditing: false,
        hasPaidCurrency: true,
        rateSource: { kind: "typed" },
      }),
    ).toBe(false);
  });

  it.each(Object.entries(sources))(
    "never refreshes a %s rate on Edit",
    (_, rateSource) => {
      expect(
        shouldRefreshOnDateChange({
          isEditing: true,
          hasPaidCurrency: true,
          rateSource,
        }),
      ).toBe(false);
    },
  );

  it("never refreshes Edit's saved rate", () => {
    expect(
      shouldRefreshOnDateChange({
        isEditing: true,
        hasPaidCurrency: true,
        rateSource: { kind: "saved" },
      }),
    ).toBe(false);
  });

  it("does nothing without a paid currency", () => {
    expect(
      shouldRefreshOnDateChange({
        isEditing: false,
        hasPaidCurrency: false,
        rateSource: { kind: "none" },
      }),
    ).toBe(false);
  });
});
