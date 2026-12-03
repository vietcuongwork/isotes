import { ACTIVITIES } from "@/domain/activities";
import { draftInitialState } from "@/stores/useExpenseSheetStore";
import { ExpenseDraft, Member } from "@/types/TExpense";

import { getAddBaseline, getIsDraftChanged } from "../expenseSheetHelpers";

jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-10-12",
}));

function member(id: string, isOwner = false): Member {
  return {
    id,
    tripId: "t1",
    name: id,
    isOwner,
    memberColor: "sand",
    createdAt: 0,
  };
}

const members = [member("you", true), member("ana"), member("ben")];
const context = { members, decimalDigits: 0 };

describe("getIsDraftChanged in Add", () => {
  const seeded = getAddBaseline(members);
  const isChanged = (patch: Partial<ExpenseDraft>) =>
    getIsDraftChanged(
      { ...seeded, ...patch },
      getAddBaseline(members),
      context,
    );

  it("is false for a seeded, untouched draft", () => {
    expect(isChanged({})).toBe(false);
  });

  it.each<[string, Partial<ExpenseDraft>]>([
    ["a typed amount", { amount: "12" }],
    ["a new payer", { paidByMemberId: "ana" }],
    ["a removed member", { selectedMemberIds: ["you", "ana"] }],
    ["a changed method", { splitMethod: "shares" }],
  ])("is true after %s", (_, patch) => {
    expect(isChanged(patch)).toBe(true);
  });

  it("is false for the empty draft before the members load", () => {
    expect(
      getIsDraftChanged(draftInitialState, getAddBaseline([]), {
        members: [],
        decimalDigits: 0,
      }),
    ).toBe(false);
  });
});

describe("getIsDraftChanged against a saved expense", () => {
  const saved: ExpenseDraft = {
    amount: "24,800",
    description: "Dinner",
    date: "2026-10-10",
    activity: ACTIVITIES[1],
    paidByMemberId: "you",
    splitMethod: "amounts",
    selectedMemberIds: ["you", "ana", "ben"],
    splitAmounts: { you: "8,268", ana: "8,266", ben: "8,266" },
    splitShares: { you: 1, ana: 1, ben: 1 },
  };
  const isChanged = (patch: Partial<ExpenseDraft>) =>
    getIsDraftChanged({ ...saved, ...patch }, saved, context);

  it("is false for the same amount typed without grouping", () => {
    expect(isChanged({ amount: "24800" })).toBe(false);
  });

  it("is false for amounts typed to what the auto split gives", () => {
    const auto: ExpenseDraft = { ...saved, splitAmounts: {} };

    expect(
      getIsDraftChanged(
        { ...auto, splitAmounts: { ana: "8,266", ben: "8,266" } },
        auto,
        context,
      ),
    ).toBe(false);
  });

  it("is false when the selected members are in another order", () => {
    expect(isChanged({ selectedMemberIds: ["ben", "ana", "you"] })).toBe(false);
  });

  it("is true after a new date", () => {
    expect(isChanged({ date: "2026-10-11" })).toBe(true);
  });

  it("is false again once a change is undone", () => {
    expect(isChanged({ description: "Lunch" })).toBe(true);
    expect(isChanged({ description: "Dinner" })).toBe(false);
  });
});
