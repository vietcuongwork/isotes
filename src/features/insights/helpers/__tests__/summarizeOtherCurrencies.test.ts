import { ACTIVITIES } from "@/domain/activities";
import { summarizeOtherCurrencies } from "@/features/insights/helpers/summarizeOtherCurrencies";
import { Expense } from "@/types/TExpense";

function makeExpense(
  id: string,
  date: string,
  createdAt: number,
  amount: number,
  paidCode: string | null,
): Expense {
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount,
    description: id,
    activity: ACTIVITIES[0],
    date,
    splitMethod: "equally",
    createdAt,
    splits: [],
    paid: paidCode
      ? {
          currency: {
            name: paidCode,
            code: paidCode,
            symbol: paidCode,
            decimalDigits: 2,
          },
          amount: amount * 2,
          rate: 0.5,
        }
      : null,
  };
}

describe("summarizeOtherCurrencies", () => {
  it("is null when every expense is in the trip currency", () => {
    expect(
      summarizeOtherCurrencies([
        makeExpense("a", "2026-11-03", 1, 100, null),
        makeExpense("b", "2026-11-04", 2, 50, null),
      ]),
    ).toBeNull();
  });

  it("sums the trip-currency amount of expenses with one paid code", () => {
    expect(
      summarizeOtherCurrencies([
        makeExpense("a", "2026-11-03", 1, 100, null),
        makeExpense("b", "2026-11-06", 2, 54, "USD"),
        makeExpense("c", "2026-11-07", 3, 6, "USD"),
      ]),
    ).toEqual({ amount: 60, codes: ["USD"] });
  });

  it("lists two codes in first-use order, not query order", () => {
    // Query order is newest first: date, then createdAt, descending. GBP's
    // first use is the earlier createdAt on Nov 5
    expect(
      summarizeOtherCurrencies([
        makeExpense("late-usd", "2026-11-09", 1, 30, "USD"),
        makeExpense("same-day-usd", "2026-11-05", 9, 10, "USD"),
        makeExpense("same-day-gbp", "2026-11-05", 4, 20, "GBP"),
        makeExpense("trip", "2026-11-04", 1, 999, null),
      ]),
    ).toEqual({ amount: 60, codes: ["GBP", "USD"] });
  });
});
