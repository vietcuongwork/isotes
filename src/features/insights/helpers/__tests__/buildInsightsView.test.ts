import { ACTIVITIES } from "@/domain/activities";
import { buildInsightsView } from "@/features/insights/helpers/buildInsightsView";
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

const TODAY = "2026-10-13";

describe("buildInsightsView", () => {
  it("is empty with no expenses", () => {
    expect(buildInsightsView({ expenses: [], today: TODAY })).toEqual({
      kind: "empty",
    });
  });

  it("is oneDay when every expense is on today", () => {
    const view = buildInsightsView({
      expenses: [makeExpense("a", TODAY, 100), makeExpense("b", TODAY, 300)],
      today: TODAY,
    });

    expect(view.kind).toBe("oneDay");
    if (view.kind !== "oneDay") return;
    expect(view.biggest.id).toBe("b");
    expect(view.series.days).toHaveLength(1);
  });

  // The range runs to today, so one day of spending still spans two columns
  it("is oneDay when every expense is on yesterday", () => {
    const view = buildInsightsView({
      expenses: [makeExpense("a", "2026-10-12", 100)],
      today: TODAY,
    });

    expect(view.kind).toBe("oneDay");
    if (view.kind !== "oneDay") return;
    expect(view.series.days).toHaveLength(2);
  });

  it("is days when spending falls on two dates", () => {
    const view = buildInsightsView({
      expenses: [
        makeExpense("a", "2026-10-12", 100),
        makeExpense("b", TODAY, 50),
      ],
      today: TODAY,
    });

    expect(view.kind).toBe("days");
    if (view.kind !== "days") return;
    expect(view.biggest.id).toBe("a");
    expect(view.series.total).toBe(150);
  });
});
