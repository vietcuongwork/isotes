import * as fc from "fast-check";

import { ACTIVITIES } from "@/domain/activities";
import { buildActivityRows } from "@/features/insights/helpers/buildActivityRows";
import { Expense } from "@/types/TExpense";

function makeExpense(activityId: string, amount: number): Expense {
  const activity = ACTIVITIES.find((candidate) => candidate.id === activityId);
  if (!activity) throw new Error(`unknown activity ${activityId}`);
  return {
    id: `${activityId}-${amount}`,
    tripId: "trip",
    paidByMemberId: "you",
    amount,
    description: "",
    activity,
    date: "2026-10-13",
    splitMethod: "equally",
    createdAt: 0,
    splits: [],
    paid: null,
  };
}

describe("buildActivityRows", () => {
  it("lists 3 activities by amount, with percentages and fills", () => {
    const { rows, more } = buildActivityRows([
      makeExpense("food", 200),
      makeExpense("lodging", 600),
      makeExpense("food", 50),
      makeExpense("transport", 150),
    ]);

    expect(
      rows.map(({ activity, amount, percent, fill }) => [
        activity.id,
        amount,
        percent,
        fill,
      ]),
    ).toEqual([
      ["lodging", 600, 60, 900],
      ["food", 250, 25, 700],
      ["transport", 150, 15, 500],
    ]);
    expect(more).toBeNull();
  });

  it("shows exactly 5 activities in full, the fifth in ink-100", () => {
    const { rows, more } = buildActivityRows([
      makeExpense("lodging", 50),
      makeExpense("food", 40),
      makeExpense("transport", 30),
      makeExpense("activities", 20),
      makeExpense("groceries", 10),
    ]);

    expect(rows.map((row) => row.fill)).toEqual([900, 700, 500, 300, 100]);
    expect(rows.map((row) => row.percent)).toEqual([33, 27, 20, 13, 7]);
    expect(more).toBeNull();
  });

  it("groups everything past the top 4 into n more", () => {
    const { rows, more } = buildActivityRows([
      makeExpense("lodging", 700),
      makeExpense("food", 100),
      makeExpense("transport", 80),
      makeExpense("activities", 50),
      makeExpense("groceries", 40),
      makeExpense("shopping", 20),
      makeExpense("fees", 10),
    ]);

    expect(rows.map((row) => row.activity.id)).toEqual([
      "lodging",
      "food",
      "transport",
      "activities",
    ]);
    expect(more).not.toBeNull();
    if (!more) return;
    expect(more.count).toBe(3);
    expect(more.amount).toBe(70);
    expect(more.percent).toBe(7);
    expect(more.rows.map((row) => row.activity.id)).toEqual([
      "groceries",
      "shopping",
      "fees",
    ]);
    expect(more.rows.map((row) => row.percent)).toEqual([4, 2, 1]);
  });

  it("orders equal amounts by the ACTIVITIES order", () => {
    const { rows } = buildActivityRows([
      makeExpense("transport", 100),
      makeExpense("lodging", 100),
      makeExpense("food", 100),
    ]);

    expect(rows.map((row) => row.activity.id)).toEqual([
      "lodging",
      "food",
      "transport",
    ]);
    // Three equal thirds: the leftover point goes to the first row
    expect(rows.map((row) => row.percent)).toEqual([34, 33, 33]);
  });

  it("is empty with no expenses", () => {
    expect(buildActivityRows([])).toEqual({ rows: [], more: null });
  });

  it("percentages, n more included, add up to 100", () => {
    const expenseArb = fc.record({
      activityIndex: fc.integer({ min: 0, max: ACTIVITIES.length - 1 }),
      cents: fc.integer({ min: 1, max: 100_000_000 }),
    });
    fc.assert(
      fc.property(fc.array(expenseArb, { minLength: 1 }), (picks) => {
        const { rows, more } = buildActivityRows(
          picks.map(({ activityIndex, cents }) =>
            makeExpense(ACTIVITIES[activityIndex].id, cents / 100),
          ),
        );
        const sum =
          rows.reduce((total, row) => total + row.percent, 0) +
          (more?.percent ?? 0);
        expect(sum).toBe(100);
      }),
    );
  });
});
