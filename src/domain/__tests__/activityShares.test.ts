import * as fc from "fast-check";

import { ACTIVITIES } from "@/domain/activities";
import { activityShares } from "@/domain/activityShares";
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

function summary(expenses: Expense[]) {
  return activityShares(expenses).map(({ activity, amount, percent }) => [
    activity.id,
    amount,
    percent,
  ]);
}

describe("activityShares", () => {
  it("sums each activity and orders by amount", () => {
    expect(
      summary([
        makeExpense("food", 200),
        makeExpense("lodging", 600),
        makeExpense("food", 50),
        makeExpense("transport", 150),
      ]),
    ).toEqual([
      ["lodging", 600, 60],
      ["food", 250, 25],
      ["transport", 150, 15],
    ]);
  });

  it("keeps ACTIVITIES order on a tie and gives the leftover point to the first row", () => {
    // 33.33 each floors to 33; the one leftover point goes to the earliest equal remainder
    expect(
      summary([
        makeExpense("transport", 1),
        makeExpense("food", 1),
        makeExpense("lodging", 1),
      ]),
    ).toEqual([
      ["lodging", 1, 34],
      ["food", 1, 33],
      ["transport", 1, 33],
    ]);
  });

  it("returns no shares for no expenses", () => {
    expect(activityShares([])).toEqual([]);
  });

  it("adds the percents up to 100", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.constantFrom(...ACTIVITIES.map((activity) => activity.id)),
            amount: fc.integer({ min: 1, max: 1_000_000 }),
          }),
          { minLength: 1 },
        ),
        (items) => {
          const shares = activityShares(
            items.map((item) => makeExpense(item.id, item.amount)),
          );
          expect(shares.reduce((sum, share) => sum + share.percent, 0)).toBe(
            100,
          );
        },
      ),
    );
  });
});
