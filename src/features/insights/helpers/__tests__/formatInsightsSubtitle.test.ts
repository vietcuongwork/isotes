import { ACTIVITIES } from "@/domain/activities";
import { buildInsightsView } from "@/features/insights/helpers/buildInsightsView";
import { formatInsightsSubtitle } from "@/features/insights/helpers/formatInsightsSubtitle";
import { Expense } from "@/types/TExpense";

function makeExpense(id: string, date: string): Expense {
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount: 100,
    description: id,
    activity: ACTIVITIES[0],
    date,
    splitMethod: "equally",
    createdAt: 0,
    splits: [],
    paid: null,
  };
}

function subtitleFor(dates: string[], today: string): string {
  const view = buildInsightsView({
    expenses: dates.map((date, i) => makeExpense(String(i), date)),
    members: [],
  });
  const [year, month, day] = today.split("-").map(Number);
  return formatInsightsSubtitle({
    tripName: "Kyoto",
    view,
    now: new Date(year, month - 1, day),
  });
}

describe("formatInsightsSubtitle", () => {
  it("is the trip name alone with no expenses", () => {
    expect(subtitleFor([], "2026-10-15")).toBe("Kyoto");
  });

  it("names the date and 1 day for spending on one date", () => {
    expect(subtitleFor(["2026-10-12"], "2026-10-12")).toBe(
      "Kyoto · Oct 12 · 1 day",
    );
  });

  it("counts the calendar days of the span, gaps included", () => {
    // 14 spending days across 40 calendar days
    const dates = [3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16]
      .map((day) => `2026-11-${String(day).padStart(2, "0")}`)
      .concat("2026-12-12");

    expect(subtitleFor(dates, "2026-12-12")).toBe(
      "Kyoto · Nov 3 – Dec 12 · 40 days",
    );
  });

  it("says no so far when the last expense is today", () => {
    const subtitle = subtitleFor(["2026-10-12", "2026-10-15"], "2026-10-15");

    expect(subtitle).toBe("Kyoto · Oct 12 – 15 · 4 days");
    expect(subtitle).not.toContain("so far");
  });

  it("counts days on a finished trip", () => {
    expect(subtitleFor(["2026-04-03", "2026-04-16"], "2026-10-15")).toBe(
      "Kyoto · Apr 3 – 16 · 14 days",
    );
  });

  it("names both months when the range crosses a month", () => {
    expect(subtitleFor(["2026-10-30", "2026-11-02"], "2026-11-02")).toBe(
      "Kyoto · Oct 30 – Nov 2 · 4 days",
    );
  });

  it("adds the year to both ends when the range isn't in this year", () => {
    expect(subtitleFor(["2025-12-30", "2026-01-02"], "2026-10-15")).toBe(
      "Kyoto · Dec 30, 2025 – Jan 2, 2026 · 4 days",
    );
    expect(subtitleFor(["2025-04-03", "2025-04-16"], "2026-10-15")).toBe(
      "Kyoto · Apr 3, 2025 – Apr 16, 2025 · 14 days",
    );
  });
});
