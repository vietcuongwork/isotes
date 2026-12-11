import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { resolveSplitAmounts } from "@/features/addExpense/split/helpers/splitHelpers";
import { Expense, Member, Split, SplitMethod } from "@/types/TExpense";

const members: Member[] = ["you", "ana", "ben"].map((id, i) => ({
  id,
  tripId: "t1",
  name: id,
  isOwner: id === "you",
  memberColor: "sand",
  paymentQr: null,
  createdAt: i,
}));

function saved(
  amount: number,
  splitMethod: SplitMethod,
  rows: [string, number, number | null][],
): Expense {
  const splits: Split[] = rows.map(([memberId, individualAmount, shares]) => ({
    id: `s-${memberId}`,
    expenseId: "e1",
    memberId,
    individualAmount,
    shares,
    paidIndividualAmount: null,
  }));
  return {
    id: "e1",
    tripId: "t1",
    paidByMemberId: "ana",
    amount,
    description: "Dinner",
    activity: ACTIVITIES[1],
    date: "2026-11-09",
    splitMethod,
    createdAt: 0,
    splits,
    paid: null,
  };
}

function resolveRows(expense: Expense, decimalDigits: number) {
  const draft = getDraftFromExpense(expense, decimalDigits);
  return resolveSplitAmounts(
    members,
    draft.splitMethod,
    expense.amount,
    decimalDigits,
    draft,
    draft.paidByMemberId,
  )
    .map((r) => [r.memberId, r.individualAmount, r.shares ?? null])
    .sort();
}

describe("getDraftFromExpense", () => {
  it.each<[string, Expense]>([
    [
      "equally with a remainder on the payer",
      saved(100, "equally", [
        ["you", 33, null],
        ["ana", 34, null],
        ["ben", 33, null],
      ]),
    ],
    [
      "amounts",
      saved(24800, "amounts", [
        ["you", 20000, null],
        ["ben", 4800, null],
      ]),
    ],
    [
      "shares",
      saved(400, "shares", [
        ["you", 100, 1],
        ["ana", 300, 3],
      ]),
    ],
  ])("resolves back to the saved rows: %s", (_, expense) => {
    expect(resolveRows(expense, 0)).toEqual(
      expense.splits
        .map((s) => [s.memberId, s.individualAmount, s.shares])
        .sort(),
    );
  });

  it("keeps the saved description, activity, date, payer and method", () => {
    const draft = getDraftFromExpense(
      saved(400, "shares", [["ana", 400, 2]]),
      0,
    );

    expect(draft).toMatchObject({
      description: "Dinner",
      activity: ACTIVITIES[1],
      date: "2026-11-09",
      paidByMemberId: "ana",
      splitMethod: "shares",
      selectedMemberIds: ["ana"],
      splitShares: { ana: 2 },
      splitAmounts: {},
    });
  });

  it.each([
    [12.5, 2, "12.5"],
    [24800, 0, "24,800"],
  ])("types %s with %s decimals as %s", (amount, digits, typed) => {
    const draft = getDraftFromExpense(
      saved(amount, "amounts", [["you", amount, null]]),
      digits,
    );

    expect(draft.amount).toBe(typed);
    expect(draft.splitAmounts).toEqual({ you: typed });
    expect(draft.splitShares).toEqual({ you: 1 });
  });

  describe("an expense paid in another currency", () => {
    const euro = CURRENCY_OPTIONS.find((c) => c.code === "EUR")!;

    // €20 at ¥162, split by amounts: Ana €12 (¥1,944), You €8 (¥1,296)
    function savedInEuros(rate: number): Expense {
      const expense = saved(3240, "amounts", [
        ["ana", 1944, null],
        ["you", 1296, null],
      ]);
      const paidAmounts: Record<string, number> = { ana: 12, you: 8 };
      return {
        ...expense,
        splits: expense.splits.map((s) => ({
          ...s,
          paidIndividualAmount: paidAmounts[s.memberId],
        })),
        paid: { currency: euro, amount: 20, rate },
      };
    }

    it("restores the paid currency, the rate and the euro amounts", () => {
      const draft = getDraftFromExpense(savedInEuros(162), 0);

      expect(draft).toMatchObject({
        paidCurrency: euro,
        rateInput: "162",
        amount: "20.00",
        splitAmounts: { ana: "12.00", you: "8.00" },
      });
    });

    it("marks the rate as the saved one", () => {
      expect(getDraftFromExpense(savedInEuros(162), 0).rateSource).toEqual({
        kind: "saved",
      });
    });

    it("types the rate as stored, up to 6 decimals", () => {
      expect(getDraftFromExpense(savedInEuros(165.5), 0).rateInput).toBe(
        "165.5",
      );
      expect(getDraftFromExpense(savedInEuros(0.005912), 0).rateInput).toBe(
        "0.005912",
      );
    });
  });

  it("leaves the lens off for an expense paid in the trip currency", () => {
    const draft = getDraftFromExpense(
      saved(3240, "equally", [["you", 3240, null]]),
      0,
    );

    expect(draft).toMatchObject({
      paidCurrency: null,
      rateInput: "",
      rateSource: { kind: "none" },
      amount: "3,240",
    });
  });
});
