import { FetchRateResult } from "../fetchRate";
import {
  getLookupDate,
  isCachedRateFresh,
  resolveStartingRate,
} from "../resolveStartingRate";

const MINUTE = 60_000;
const today = "2026-12-07";
const now = new Date(2026, 11, 7, 12, 0).getTime();

const ok: FetchRateResult = { kind: "ok", rate: 174.18 };
const failed: FetchRateResult = { kind: "failed" };
const newestCached = { date: "2026-10-10", rate: 161.4, fetchedAt: 1000 };

describe("resolveStartingRate", () => {
  it("fills an ok fetch as fetched, with the rate as returned", () => {
    expect(
      resolveStartingRate({
        now,
        today,
        date: today,
        cached: null,
        newestCached: null,
        tripRate: null,
        fetched: ok,
      }),
    ).toEqual({
      rateInput: "174.18",
      rateSource: { kind: "fetched", date: today, fetchedAt: now },
    });
  });

  it("uses a fresh cached row as fetched, with its own fetch time", () => {
    const cached = { date: today, rate: 175.02, fetchedAt: now - 59 * MINUTE };
    expect(
      resolveStartingRate({
        now,
        today,
        date: today,
        cached,
        newestCached: cached,
        tripRate: 162,
        fetched: null,
      }),
    ).toEqual({
      rateInput: "175.02",
      rateSource: { kind: "fetched", date: today, fetchedAt: cached.fetchedAt },
    });
  });

  // Criterion 1: fresh, then newest cached, then the trip's last rate, then none
  it.each([
    [
      "ok fetch, cached row, trip rate → fetched",
      ok,
      newestCached,
      162,
      "fetched",
      "174.18",
    ],
    [
      "ok fetch, cached row → fetched",
      ok,
      newestCached,
      null,
      "fetched",
      "174.18",
    ],
    ["ok fetch, trip rate → fetched", ok, null, 162, "fetched", "174.18"],
    ["ok fetch alone → fetched", ok, null, null, "fetched", "174.18"],
    [
      "failed fetch, cached row, trip rate → cached",
      failed,
      newestCached,
      162,
      "cached",
      "161.4",
    ],
    [
      "failed fetch, cached row → cached",
      failed,
      newestCached,
      null,
      "cached",
      "161.4",
    ],
    ["failed fetch, trip rate → trip", failed, null, 162, "trip", "162"],
    ["failed fetch alone → none", failed, null, null, "none", ""],
  ] as const)("%s", (_, fetched, newest, tripRate, kind, rateInput) => {
    const { rateSource, rateInput: input } = resolveStartingRate({
      now,
      today,
      date: today,
      cached: null,
      newestCached: newest,
      tripRate,
      fetched,
    });
    expect(rateSource.kind).toBe(kind);
    expect(input).toBe(rateInput);
  });

  it("marks the newest cached row with its own date", () => {
    expect(
      resolveStartingRate({
        now,
        today,
        date: today,
        cached: null,
        newestCached,
        tripRate: null,
        fetched: failed,
      }).rateSource,
    ).toEqual({ kind: "cached", date: "2026-10-10" });
  });
});

// Criterion 2: today's row expires after 60 minutes, a past date's never does
describe("isCachedRateFresh", () => {
  it.each([
    ["today's row at 59 minutes is fresh", today, 59 * MINUTE, true],
    ["today's row at 61 minutes is stale", today, 61 * MINUTE, false],
    [
      "a past date's row at 30 days is fresh",
      "2026-11-07",
      30 * 24 * 60 * MINUTE,
      true,
    ],
  ])("%s", (_, date, age, fresh) => {
    const cached = { date, rate: 174.18, fetchedAt: now - age };
    expect(isCachedRateFresh({ cached, today, now })).toBe(fresh);
  });

  it("counts a missing row as stale", () => {
    expect(isCachedRateFresh({ cached: null, today, now })).toBe(false);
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
