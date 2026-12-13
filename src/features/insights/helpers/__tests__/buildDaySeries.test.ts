import { ACTIVITIES } from "@/domain/activities";
import { buildDaySeries } from "@/features/insights/helpers/buildDaySeries";
import { Expense } from "@/types/TExpense";

function makeExpense(id: string, date: string, amount: number): Expense {
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount,
    description: id,
    activity: ACTIVITIES[0],
    date,
    splitMethod: "equally",
    createdAt: 0,
    splits: [],
    paid: null,
  };
}

describe("buildDaySeries", () => {
  it("keeps spending days only, oldest first, with their totals", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("b", "2026-10-13", 100),
        makeExpense("c", "2026-10-13", 50),
        makeExpense("a", "2026-10-12", 300),
      ],
    });

    expect(series).toEqual({
      days: [
        { dateId: "2026-10-12", total: 300 },
        { dateId: "2026-10-13", total: 150 },
      ],
      total: 450,
      average: 225,
      highlightDateId: "2026-10-12",
      firstDateId: "2026-10-12",
      lastDateId: "2026-10-13",
      spanDays: 2,
    });
  });

  it("gives a gap no column, averages over spending days and counts the gap in the span", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-01", 300),
        makeExpense("b", "2026-10-03", 300),
      ],
    });

    expect(series.days.map((day) => day.dateId)).toEqual([
      "2026-10-01",
      "2026-10-03",
    ]);
    expect(series.total).toBe(600);
    expect(series.average).toBe(300);
    expect(series.spanDays).toBe(3);
  });

  it("adds no column for today when the last expense was yesterday", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-11", 200),
        makeExpense("b", "2026-10-12", 100),
      ],
    });

    expect(series.days.map((day) => day.dateId)).toEqual([
      "2026-10-11",
      "2026-10-12",
    ]);
    expect(series.average).toBe(150);
    expect(series.highlightDateId).toBe("2026-10-11");
  });

  it("gives an expense dated after today an ordinary column", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-12", 100),
        makeExpense("b", "2026-10-15", 200),
      ],
    });

    expect(series.days).toEqual([
      { dateId: "2026-10-12", total: 100 },
      { dateId: "2026-10-15", total: 200 },
    ]);
    expect(series.highlightDateId).toBe("2026-10-15");
    expect(series.spanDays).toBe(4);
  });

  it("highlights the earlier day when two days tie", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-03", 500),
        makeExpense("b", "2026-10-01", 500),
        makeExpense("c", "2026-10-02", 100),
      ],
    });

    expect(series.highlightDateId).toBe("2026-10-01");
  });

  it("counts the span across a month end", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-30", 100),
        makeExpense("b", "2026-11-02", 100),
      ],
    });

    expect(series.spanDays).toBe(4);
  });

  // New York falls back on 2026-11-01, a 25-hour day, so a 24-hour step from
  // its midnight stays on Nov 1. Jest's process.env can't move the clock's
  // zone: run with TZ=America/New_York on the command to exercise it.
  it("counts the span across the daylight-saving change", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-31", 100),
        makeExpense("b", "2026-11-02", 100),
      ],
    });

    expect(series.spanDays).toBe(3);
  });
});
