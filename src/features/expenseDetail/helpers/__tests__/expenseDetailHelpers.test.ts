import { Currency } from "@/types/TCreateTrip";
import { Expense, Member, Split } from "@/types/TExpense";
import {
  getEditedCountLabel,
  getEditHistorySubtitle,
  getExpensePosition,
  getIndexAfterDelete,
  getPagerState,
  getSplitSheet,
  getSplitSummary,
  shouldEndEdit,
} from "../expenseDetailHelpers";

const split = (
  memberId: string,
  individualAmount: number,
  shares: number | null = null,
): Split => ({
  id: `s-${memberId}`,
  expenseId: "e1",
  memberId,
  individualAmount,
  shares,
  paidIndividualAmount: null,
});

describe("getExpensePosition", () => {
  const base = { ownerId: "me", payerName: "Ana", decimalDigits: 2 };

  it("owes the payer their share when someone else paid and you're in", () => {
    expect(
      getExpensePosition({
        ...base,
        expense: { paidByMemberId: "ana", amount: 40 },
        splits: [split("me", 15), split("ana", 25)],
      }),
    ).toEqual({ tone: "owe", label: "You owe Ana", amount: 15 });
  });

  it("gets back the amount minus your share when you paid for others", () => {
    expect(
      getExpensePosition({
        ...base,
        expense: { paidByMemberId: "me", amount: 60 },
        splits: [split("me", 20), split("ana", 20), split("ben", 20)],
      }),
    ).toEqual({ tone: "get", label: "You get back", amount: 40 });
  });

  it("gets back the full amount when you paid and aren't in the split", () => {
    expect(
      getExpensePosition({
        ...base,
        expense: { paidByMemberId: "me", amount: 30 },
        splits: [split("ana", 15), split("ben", 15)],
      }),
    ).toEqual({ tone: "get", label: "You get back", amount: 30 });
  });

  it("settles nothing when you paid and are the only person", () => {
    expect(
      getExpensePosition({
        ...base,
        expense: { paidByMemberId: "me", amount: 12 },
        splits: [split("me", 12)],
      }),
    ).toEqual({ tone: "neutral", label: "Just you, nothing to settle" });
  });

  it("is neutral when someone else paid and you're not in the split", () => {
    expect(
      getExpensePosition({
        ...base,
        expense: { paidByMemberId: "ana", amount: 30 },
        splits: [split("ben", 30)],
      }),
    ).toEqual({ tone: "neutral", label: "You're not in this split" });
  });

  it("rounds float dust from real-column shares", () => {
    const result = getExpensePosition({
      ...base,
      expense: { paidByMemberId: "ana", amount: 0.3 },
      splits: [split("me", 0.1 + 0.2), split("ana", 0)],
    });
    expect(result).toMatchObject({ tone: "owe", amount: 0.3 });
  });
});

describe("getPagerState", () => {
  it("disables up on the first expense", () => {
    expect(getPagerState(0, 3)).toEqual({
      label: "Expense 1 of 3",
      canUp: false,
      canDown: true,
    });
  });

  it("enables both in the middle", () => {
    expect(getPagerState(1, 3)).toEqual({
      label: "Expense 2 of 3",
      canUp: true,
      canDown: true,
    });
  });

  it("disables down on the last expense", () => {
    expect(getPagerState(2, 3)).toEqual({
      label: "Expense 3 of 3",
      canUp: true,
      canDown: false,
    });
  });

  it("disables both for a single expense", () => {
    expect(getPagerState(0, 1)).toEqual({
      label: "Expense 1 of 1",
      canUp: false,
      canDown: false,
    });
  });
});

describe("getSplitSummary", () => {
  const yen: Currency = {
    code: "JPY",
    name: "Japanese Yen",
    symbol: "¥",
    decimalDigits: 0,
  };
  const usd: Currency = {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    decimalDigits: 2,
  };

  it("summarises an equal split by its smallest share", () => {
    const result = getSplitSummary({
      expense: {
        amount: 24800,
        splitMethod: "equally",
        splits: [
          split("a", 6200),
          split("b", 6200),
          split("c", 6200),
          split("d", 6200),
        ],
      },
      currency: yen,
    });
    expect(result.label).toBe("Split equally · 4 people");
    expect(result.result).toBe("¥6,200 each");
    expect(result.accessibilityLabel).toBe(
      "Split equally between 4 people, ¥6,200 each. View the split",
    );
  });

  it("uses the smallest share when the payer holds a remainder", () => {
    const result = getSplitSummary({
      expense: {
        amount: 100,
        splitMethod: "equally",
        splits: [split("a", 33.34), split("b", 33.33), split("c", 33.33)],
      },
      currency: usd,
    });
    expect(result.result).toBe("$33.33 each");
  });

  it("gives a range for split by amounts", () => {
    const result = getSplitSummary({
      expense: {
        amount: 2080,
        splitMethod: "amounts",
        splits: [split("a", 520), split("b", 520), split("c", 1040)],
      },
      currency: yen,
    });
    expect(result.label).toBe("Split by amounts · 3 people");
    expect(result.result).toBe("¥520 to ¥1,040 each");
  });

  it("collapses to one amount when every share matches", () => {
    const result = getSplitSummary({
      expense: {
        amount: 20,
        splitMethod: "amounts",
        splits: [split("a", 10), split("b", 10)],
      },
      currency: usd,
    });
    expect(result.result).toBe("$10.00 each");
  });

  it("gives the amount per share for split by shares", () => {
    const result = getSplitSummary({
      expense: {
        amount: 40,
        splitMethod: "shares",
        splits: [split("a", 10, 1), split("b", 10, 1), split("c", 20, 2)],
      },
      currency: usd,
    });
    expect(result.label).toBe("Split by shares · 3 people");
    expect(result.result).toBe("$10.00 per share");
  });

  it("says '1 person' for a single-person split", () => {
    const result = getSplitSummary({
      expense: {
        amount: 12,
        splitMethod: "equally",
        splits: [split("a", 12)],
      },
      currency: usd,
    });
    expect(result.countLabel).toBe("1 person");
    expect(result.label).toBe("Split equally · 1 person");
  });
});

describe("getSplitSheet", () => {
  const usd: Currency = {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    decimalDigits: 2,
  };
  const member = (
    id: string,
    name: string,
    isOwner = false,
    memberColor: Member["memberColor"] = "coral",
  ): Member => ({
    id,
    tripId: "t1",
    name,
    isOwner,
    memberColor,
    paymentQr: null,
    createdAt: 0,
  });
  const members = [
    member("me", "Viet", true),
    member("ana", "Ana"),
    member("ben", "Ben"),
  ];
  const expense = (
    overrides: Partial<Expense> & Pick<Expense, "splits">,
  ): Expense => ({
    id: "e1",
    tripId: "t1",
    paidByMemberId: "me",
    amount: 60,
    description: "Dinner",
    activity: { id: "food", label: "Food", Icon: (() => null) as never },
    date: "2026-10-12",
    splitMethod: "equally",
    createdAt: 0,
    paid: null,
    ...overrides,
  });

  it("lists an equal split in trip order with the payer's caption", () => {
    const sheet = getSplitSheet({
      expense: expense({
        splits: [split("ben", 20), split("me", 20), split("ana", 20)],
      }),
      members,
      currency: usd,
    });
    expect(sheet.title).toBe("Split equally");
    expect(sheet.amountLine).toBe("$60.00");
    expect(sheet.paidByLine).toBe("paid by You");
    expect(sheet.countLabel).toBe("3 people");
    expect(sheet.rows.map((r) => r.id)).toEqual(["me", "ana", "ben"]);
    expect(sheet.rows[0]).toMatchObject({
      name: "You",
      initial: "V",
      share: "$20.00",
      caption: "Paid $60.00",
      accessibilityLabel: "You, $20.00, paid $60.00",
    });
    expect(sheet.rows[1].caption).toBeUndefined();
    expect(sheet.rows[1].accessibilityLabel).toBe("Ana, $20.00");
  });

  it("shows each person's amount for an amounts split", () => {
    const sheet = getSplitSheet({
      expense: expense({
        amount: 40,
        paidByMemberId: "ana",
        splitMethod: "amounts",
        splits: [split("me", 15), split("ana", 25)],
      }),
      members,
      currency: usd,
    });
    expect(sheet.title).toBe("Split by amounts");
    expect(sheet.paidByLine).toBe("paid by Ana");
    expect(sheet.rows.map((r) => r.share)).toEqual(["$15.00", "$25.00"]);
    expect(sheet.rows[1].caption).toBe("Paid $40.00");
  });

  it("adds share counts in a shares split, '1 share' for one", () => {
    const sheet = getSplitSheet({
      expense: expense({
        amount: 40,
        paidByMemberId: "ben",
        splitMethod: "shares",
        splits: [split("me", 10, 1), split("ana", 30, 3)],
      }),
      members,
      currency: usd,
    });
    expect(sheet.rows[0].sharesLabel).toBe("1 share");
    expect(sheet.rows[1].sharesLabel).toBe("3 shares");
    expect(sheet.rows[1].accessibilityLabel).toBe("Ana, $30.00, 3 shares");
  });

  it("puts no caption anywhere when the payer isn't in the split", () => {
    const sheet = getSplitSheet({
      expense: expense({
        paidByMemberId: "ben",
        splits: [split("me", 30), split("ana", 30)],
      }),
      members,
      currency: usd,
    });
    expect(sheet.rows.every((r) => r.caption === undefined)).toBe(true);
    expect(sheet.paidByLine).toBe("paid by Ben");
  });

  it("handles one person", () => {
    const sheet = getSplitSheet({
      expense: expense({ amount: 12, splits: [split("me", 12)] }),
      members,
      currency: usd,
    });
    expect(sheet.countLabel).toBe("1 person");
    expect(sheet.rows).toHaveLength(1);
  });
});

describe("getIndexAfterDelete", () => {
  it("lands on the expense above, or the new first", () => {
    expect(getIndexAfterDelete(0, 3)).toBe(0); // first
    expect(getIndexAfterDelete(2, 3)).toBe(1); // middle or last
    expect(getIndexAfterDelete(3, 3)).toBe(2); // last of four
  });

  it("is null when nothing remains", () => {
    expect(getIndexAfterDelete(0, 0)).toBeNull(); // only
  });
});

describe("shouldEndEdit", () => {
  it("is false with no edit", () => {
    expect(shouldEndEdit(null, "a")).toBe(false);
  });

  it("keeps the draft on its own expense", () => {
    expect(shouldEndEdit("a", "a")).toBe(false);
  });

  it("drops the draft on another expense", () => {
    expect(shouldEndEdit("a", "b")).toBe(true);
  });

  it("waits while no expense is on screen", () => {
    expect(shouldEndEdit("a", undefined)).toBe(false);
  });
});

describe("getEditedCountLabel", () => {
  it.each([
    [1, "Edited once"],
    [2, "Edited twice"],
    [3, "Edited 3 times"],
    [12, "Edited 12 times"],
  ])("words %i saves as %s", (count, label) => {
    expect(getEditedCountLabel(count)).toBe(label);
  });
});

describe("getEditHistorySubtitle", () => {
  const now = new Date(2026, 11, 12, 20, 0);

  it.each([
    [2, new Date(2026, 11, 12, 9, 14), "Edited twice · last today by You"],
    [2, new Date(2026, 9, 13, 9, 14), "Edited twice · last Oct 13 by You"],
    [
      3,
      new Date(2025, 9, 13, 9, 14),
      "Edited 3 times · last Oct 13, 2025 by You",
    ],
  ])("words %i saves, the newest at %s", (count, last, expected) => {
    expect(getEditHistorySubtitle(count, last.getTime(), now)).toBe(expected);
  });

  it("falls back to the count when the time is unknown", () => {
    expect(getEditHistorySubtitle(1, null, now)).toBe("Edited once");
  });
});
