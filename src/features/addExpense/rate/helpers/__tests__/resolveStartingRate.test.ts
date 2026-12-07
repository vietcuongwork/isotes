import { getLookupDate, resolveStartingRate } from "../resolveStartingRate";

describe("resolveStartingRate", () => {
  it("fills an ok fetch as fetched, with the rate as returned", () => {
    expect(
      resolveStartingRate({
        date: "2026-12-07",
        now: 1000,
        fetched: { kind: "ok", rate: 174.18 },
      }),
    ).toEqual({
      rateInput: "174.18",
      rateSource: { kind: "fetched", date: "2026-12-07", fetchedAt: 1000 },
    });
  });

  it("leaves a failed fetch empty, with no source", () => {
    expect(
      resolveStartingRate({
        date: "2026-12-07",
        now: 1000,
        fetched: { kind: "failed" },
      }),
    ).toEqual({ rateInput: "", rateSource: { kind: "none" } });
  });
});

describe("getLookupDate", () => {
  it("caps a future date at today", () => {
    expect(getLookupDate("2026-12-09", "2026-12-07")).toBe("2026-12-07");
  });

  it("keeps an earlier date", () => {
    expect(getLookupDate("2026-12-01", "2026-12-07")).toBe("2026-12-01");
  });
});
