import { formatShortDate, formatWeekdayDate } from "@/utils/date";

describe("formatShortDate", () => {
  it("drops the year when the date is in now's year", () => {
    expect(formatShortDate("2026-10-12", new Date(2026, 11, 25))).toBe(
      "Oct 12",
    );
  });

  it("keeps the year when the date isn't in now's year", () => {
    expect(formatShortDate("2026-10-12", new Date(2027, 0, 3))).toBe(
      "Oct 12, 2026",
    );
  });

  it("doesn't shift the day at either end of a month", () => {
    const now = new Date(2026, 5, 1);
    expect(formatShortDate("2026-01-01", now)).toBe("Jan 1");
    expect(formatShortDate("2026-12-31", now)).toBe("Dec 31");
  });
});

describe("formatWeekdayDate", () => {
  it("shows the weekday, month and day with no year", () => {
    expect(formatWeekdayDate("2026-10-12")).toBe("Mon, Oct 12");
  });

  it("doesn't shift the day at either end of a month", () => {
    expect(formatWeekdayDate("2026-01-01")).toBe("Thu, Jan 1");
    expect(formatWeekdayDate("2026-12-31")).toBe("Thu, Dec 31");
  });
});
