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
  it("is ongoing when the last expense is today, and highlights today", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-12", 300),
        makeExpense("b", "2026-10-13", 100),
        makeExpense("c", "2026-10-13", 50),
      ],
      today: "2026-10-13",
    });

    expect(series).toEqual({
      kind: "ongoing",
      days: [
        { dateId: "2026-10-12", total: 300 },
        { dateId: "2026-10-13", total: 150 },
      ],
      total: 450,
      average: 225,
      highlightDateId: "2026-10-13",
    });
  });

  it("stays ongoing with an empty Today column when the last expense was yesterday", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-11", 200),
        makeExpense("b", "2026-10-12", 100),
      ],
      today: "2026-10-13",
    });

    expect(series.kind).toBe("ongoing");
    expect(series.days).toEqual([
      { dateId: "2026-10-11", total: 200 },
      { dateId: "2026-10-12", total: 100 },
      { dateId: "2026-10-13", total: 0 },
    ]);
    expect(series.average).toBe(100);
    expect(series.highlightDateId).toBe("2026-10-13");
  });

  it("is finished when the last expense is two or more days ago, and highlights the biggest day", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-01", 100),
        makeExpense("b", "2026-10-02", 400),
        makeExpense("c", "2026-10-03", 200),
      ],
      today: "2026-10-13",
    });

    expect(series.kind).toBe("finished");
    expect(series.days.map((day) => day.dateId)).toEqual([
      "2026-10-01",
      "2026-10-02",
      "2026-10-03",
    ]);
    expect(series.highlightDateId).toBe("2026-10-02");
  });

  it("is finished, ending at that date, when an expense is dated after today", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-12", 100),
        makeExpense("b", "2026-10-15", 100),
      ],
      today: "2026-10-13",
    });

    expect(series.kind).toBe("finished");
    expect(series.days.at(-1)).toEqual({ dateId: "2026-10-15", total: 100 });
    expect(series.days).toHaveLength(4);
  });

  it("counts an empty day in the middle toward the average", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-01", 300),
        makeExpense("b", "2026-10-03", 300),
      ],
      today: "2026-10-20",
    });

    expect(series.days[1]).toEqual({ dateId: "2026-10-02", total: 0 });
    expect(series.total).toBe(600);
    expect(series.average).toBe(200);
  });

  it("highlights the earlier day when two finished days tie", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-03", 500),
        makeExpense("b", "2026-10-01", 500),
        makeExpense("c", "2026-10-02", 100),
      ],
      today: "2026-10-20",
    });

    expect(series.highlightDateId).toBe("2026-10-01");
  });

  it("steps across a month end", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-30", 100),
        makeExpense("b", "2026-11-02", 100),
      ],
      today: "2026-11-02",
    });

    expect(series.days.map((day) => day.dateId)).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
  });

  // New York falls back on 2026-11-01, a 25-hour day, so a 24-hour step from
  // its midnight stays on Nov 1. Jest's process.env can't move the clock's
  // zone: run with TZ=America/New_York on the command to exercise it.
  it("steps across the daylight-saving change without repeating or skipping a day", () => {
    const series = buildDaySeries({
      expenses: [
        makeExpense("a", "2026-10-31", 100),
        makeExpense("b", "2026-11-02", 100),
      ],
      today: "2026-11-20",
    });

    expect(series.days.map((day) => day.dateId)).toEqual([
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
  });
});
