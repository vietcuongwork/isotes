import { ACTIVITIES } from "@/domain/activities";
import { findBiggestExpense } from "@/features/insights/helpers/findBiggestExpense";
import { Expense } from "@/types/TExpense";

function makeExpense(
  id: string,
  date: string,
  amount: number,
  createdAt: number,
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
    paid: null,
  };
}

describe("findBiggestExpense", () => {
  it("picks the largest amount", () => {
    const biggest = findBiggestExpense([
      makeExpense("small", "2026-10-13", 100, 1),
      makeExpense("large", "2026-10-12", 900, 2),
    ]);

    expect(biggest.id).toBe("large");
  });

  // The query lists newest dates first, so the first match is the later date
  it("picks the earlier date when amounts tie", () => {
    const biggest = findBiggestExpense([
      makeExpense("later", "2026-10-13", 500, 1),
      makeExpense("earlier", "2026-10-12", 500, 2),
    ]);

    expect(biggest.id).toBe("earlier");
  });

  it("picks the earlier createdAt when amount and date tie", () => {
    const biggest = findBiggestExpense([
      makeExpense("second", "2026-10-12", 500, 20),
      makeExpense("first", "2026-10-12", 500, 10),
    ]);

    expect(biggest.id).toBe("first");
  });
});
