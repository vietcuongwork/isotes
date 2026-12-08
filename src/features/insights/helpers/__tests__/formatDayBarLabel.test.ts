import {
  formatDayBarLabel,
  formatDayColumnLabel,
} from "@/features/insights/helpers/formatDayBarLabel";

describe("formatDayBarLabel", () => {
  it("reads the full weekday, the date and the amount", () => {
    expect(formatDayBarLabel("2026-10-12", "¥52,300")).toBe(
      "Monday Oct 12, ¥52,300",
    );
  });
});

describe("formatDayColumnLabel", () => {
  it("is the short weekday and the day of the month", () => {
    expect(formatDayColumnLabel("2026-10-12")).toBe("Mon 12");
    expect(formatDayColumnLabel("2026-11-01")).toBe("Sun 1");
  });
});
