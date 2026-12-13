import { dayBarTone } from "@/features/insights/helpers/dayBarTone";

const DAYS = { highlightDateId: "2026-10-10", today: "2026-10-13" };

describe("dayBarTone", () => {
  it("is biggest for the highlighted day", () => {
    expect(dayBarTone({ ...DAYS, dateId: "2026-10-10" })).toBe("biggest");
  });

  it("is today for today", () => {
    expect(dayBarTone({ ...DAYS, dateId: "2026-10-13" })).toBe("today");
  });

  it("is plain for any other day", () => {
    expect(dayBarTone({ ...DAYS, dateId: "2026-10-11" })).toBe("plain");
  });

  it("stays biggest when today is the biggest day", () => {
    expect(
      dayBarTone({
        dateId: "2026-10-13",
        highlightDateId: "2026-10-13",
        today: "2026-10-13",
      }),
    ).toBe("biggest");
  });
});
