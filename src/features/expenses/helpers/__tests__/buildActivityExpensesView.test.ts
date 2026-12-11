import { ACTIVITIES } from "@/domain/activities";
import { activityShares } from "@/domain/activityShares";
import { buildActivityExpensesView } from "@/features/expenses/helpers/buildActivityExpensesView";
import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";

const EUR: Currency = {
  name: "Euro",
  code: "EUR",
  symbol: "€",
  decimalDigits: 2,
};

function makeExpense(
  id: string,
  activityId: string,
  amount: number,
  date: string,
): Expense {
  const activity = ACTIVITIES.find((candidate) => candidate.id === activityId);
  if (!activity) throw new Error(`unknown activity ${activityId}`);
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount,
    description: "",
    activity,
    date,
    splitMethod: "equally",
    createdAt: 0,
    splits: [],
    paid: null,
  };
}

// In the query's order: date desc, then createdAt desc
const TRIP = [
  makeExpense("dinner", "food", 30, "2026-11-04"),
  makeExpense("taxi", "transport", 54, "2026-11-04"),
  makeExpense("coffee", "food", 6.4, "2026-11-04"),
  makeExpense("hotel", "lodging", 219.4, "2026-11-03"),
  makeExpense("lunch", "food", 12, "2026-11-03"),
];

function build(activityId: string, expenses: Expense[] = TRIP) {
  return buildActivityExpensesView({ expenses, activityId, currency: EUR });
}

describe("buildActivityExpensesView", () => {
  it("lists only the activity's expenses by day, in input order, with the day's activity total", () => {
    const view = build("food");
    if (view.kind !== "list") throw new Error("expected a list");
    expect(
      view.days.map((day) => [
        day.dateId,
        day.total,
        day.expenses.map((e) => e.id),
      ]),
    ).toEqual([
      ["2026-11-04", 36.4, ["dinner", "coffee"]],
      ["2026-11-03", 12, ["lunch"]],
    ]);
  });

  it("captions the total, count and the same percent as the Insights row", () => {
    const view = build("food");
    // The Insights rows take their amount and percent from activityShares
    const row = activityShares(TRIP).find((r) => r.activity.id === "food");
    if (view.kind !== "list" || !row) {
      throw new Error("expected a list and a row");
    }
    expect([view.activityLabel, view.total, view.count, view.percent]).toEqual([
      "Food",
      row.amount,
      3,
      row.percent,
    ]);
    expect(view.caption).toBe(
      `€48.40 · 3 expenses · ${row.percent}% of spending`,
    );
  });

  it("says 1 expense for one", () => {
    const view = build("lodging");
    if (view.kind !== "list") throw new Error("expected a list");
    expect(view.caption).toMatch(/^€219\.40 · 1 expense · \d+% of spending$/);
  });

  it("says 100% when the activity is the whole trip", () => {
    const view = build("food", [makeExpense("a", "food", 12, "2026-11-03")]);
    if (view.kind !== "list") throw new Error("expected a list");
    expect(view.caption).toBe("€12.00 · 1 expense · 100% of spending");
  });

  it("is empty, with the activity's copy, when the activity has no expenses", () => {
    expect(build("fees")).toEqual({
      kind: "empty",
      activityLabel: "Fees",
      heading: "No Fees expenses",
      caption: "Expenses you tag Fees show up here",
    });
  });

  it("is empty when the trip has no expenses at all", () => {
    expect(build("food", [])).toEqual({
      kind: "empty",
      activityLabel: "Food",
      heading: "No Food expenses",
      caption: "Expenses you tag Food show up here",
    });
  });

  it("is empty and titled Expenses for an id outside ACTIVITIES", () => {
    expect(build("karaoke")).toEqual({
      kind: "empty",
      activityLabel: null,
      heading: "No expenses",
      caption: null,
    });
  });
});
