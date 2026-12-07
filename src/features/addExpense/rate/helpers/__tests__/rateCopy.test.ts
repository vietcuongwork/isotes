import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { getBackLabel, getRateLineLabel, getRateNote } from "../rateCopy";

const today = "2026-12-07";
const fetched = {
  kind: "fetched",
  date: today,
  fetchedAt: new Date(2026, 11, 7, 9, 40).getTime(),
} as const;
const cached = { kind: "cached", date: "2026-10-10" } as const;
const currency = (code: string) => {
  const found = CURRENCY_OPTIONS.find((c) => c.code === code);
  if (!found) throw new Error(`no currency ${code}`);
  return found;
};

describe("getRateNote", () => {
  it("names the fetch time for today's fetched rate", () => {
    expect(
      getRateNote({
        source: fetched,
        edited: false,
        hasRate: true,
        today,
        date: today,
      }),
    ).toEqual({
      text: "Today's rate, fetched at 09:40. Your bank or card may have charged a little more.",
      tone: "muted",
    });
  });

  it.each([
    ["an edited fetched rate", fetched, true],
    ["a typed rate", { kind: "typed" } as const, false],
    ["an edited offline rate", cached, true],
  ])("calls %s yours", (_, source, edited) => {
    expect(
      getRateNote({ source, edited, hasRate: true, today, date: today }),
    ).toEqual({
      text: "Your rate. It is saved with this expense.",
      tone: "muted",
    });
  });

  it("asks for a rate when the field is empty", () => {
    expect(
      getRateNote({
        source: fetched,
        edited: true,
        hasRate: false,
        today,
        date: today,
      }),
    ).toEqual({
      text: "Type the rate from your bank or card app.",
      tone: "muted",
    });
  });

  it("names the cached date for an offline rate on today's expense", () => {
    expect(
      getRateNote({
        source: cached,
        edited: false,
        hasRate: true,
        today,
        date: today,
      }),
    ).toEqual({
      text: "You're offline, so this is the last rate we saved, from Oct 10. Edit it if you know today's.",
      tone: "strong",
    });
  });

  it("names the expense's date for an offline rate on a back-dated expense", () => {
    expect(
      getRateNote({
        source: cached,
        edited: false,
        hasRate: true,
        today,
        date: "2026-12-05",
      }),
    ).toEqual({
      text: "You're offline, so this is the last rate we saved, from Oct 10. Edit it if you know the rate for Dec 5.",
      tone: "strong",
    });
  });

  it("calls the trip's rate the last one on this trip", () => {
    expect(
      getRateNote({
        source: { kind: "trip" },
        edited: false,
        hasRate: true,
        today,
        date: today,
      }),
    ).toEqual({ text: "Your last rate on this trip.", tone: "strong" });
  });

  it("names the date for a rate fetched for an earlier day", () => {
    expect(
      getRateNote({
        source: { kind: "fetched", date: "2026-12-06", fetchedAt: 0 },
        edited: false,
        hasRate: true,
        today,
        date: "2026-12-06",
      }),
    ).toEqual({
      text: "Rate for Dec 6. Your bank or card may have charged a little more.",
      tone: "muted",
    });
  });

  it("calls Edit's rate the one saved with this expense", () => {
    expect(
      getRateNote({
        source: { kind: "saved" },
        edited: false,
        hasRate: true,
        today,
        date: today,
      }),
    ).toEqual({ text: "The rate saved with this expense.", tone: "muted" });
  });

  it("calls an edited saved rate yours", () => {
    expect(
      getRateNote({
        source: { kind: "saved" },
        edited: true,
        hasRate: true,
        today,
        date: today,
      }),
    ).toEqual({
      text: "Your rate. It is saved with this expense.",
      tone: "muted",
    });
  });

  // Sources whose copy doesn't name a date read the same on a back-dated expense
  it.each([
    [
      "trip",
      { kind: "trip" } as const,
      "Your last rate on this trip.",
      "strong",
    ],
    [
      "typed",
      { kind: "typed" } as const,
      "Your rate. It is saved with this expense.",
      "muted",
    ],
    [
      "saved",
      { kind: "saved" } as const,
      "The rate saved with this expense.",
      "muted",
    ],
  ])("reads the %s note on an earlier date", (_, source, text, tone) => {
    expect(
      getRateNote({
        source,
        edited: false,
        hasRate: true,
        today,
        date: "2026-12-06",
      }),
    ).toEqual({ text, tone });
  });
});

describe("getRateLineLabel", () => {
  const paid = currency("EUR");
  const trip = currency("JPY");

  it("adds the offline tag before the action", () => {
    expect(
      getRateLineLabel({
        savedAs: "¥3,228",
        rate: 161.4,
        paid,
        trip,
        offline: true,
      }),
    ).toBe("Saved as ¥3,228, rate €1 equals ¥161.4, offline rate, edit rate");
  });

  it("reads a fetched rate with no tag", () => {
    expect(
      getRateLineLabel({
        savedAs: "¥3,484",
        rate: 174.19,
        paid,
        trip,
        offline: false,
      }),
    ).toBe("Saved as ¥3,484, rate €1 equals ¥174.2, edit rate");
  });

  it("asks for a rate when there is none", () => {
    expect(
      getRateLineLabel({
        savedAs: null,
        rate: null,
        paid,
        trip,
        offline: false,
      }),
    ).toBe("Add a rate");
  });
});

describe("getBackLabel", () => {
  const trip = currency("JPY");

  it("offers today's rate on Add for today", () => {
    expect(
      getBackLabel({ mode: "add", today, date: today, rate: 174.18, trip }),
    ).toBe("Back to today's rate (¥174.2)");
  });

  it("names the date on Add for an earlier date", () => {
    expect(
      getBackLabel({
        mode: "add",
        today,
        date: "2026-12-06",
        rate: 174.12,
        trip,
      }),
    ).toBe("Back to the rate for Dec 6 (¥174.1)");
  });

  it("offers the date's rate on Edit", () => {
    expect(
      getBackLabel({
        mode: "edit",
        today,
        date: "2026-12-06",
        rate: 174.12,
        trip,
      }),
    ).toBe("Use the rate for Dec 6 (¥174.1)");
  });
});
