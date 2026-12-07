import { buildExpenseSnapshot, isSnapshotChanged } from "../expenseRevision";

const expense = {
  amount: 30,
  description: "Dinner",
  activityId: "food",
  date: "2026-10-12",
  splitMethod: "equally" as const,
  paidByMemberId: "m-a",
};
const splits = [
  { memberId: "m-a", individualAmount: 15 },
  { memberId: "m-b", individualAmount: 15 },
];
const people = [
  { id: "m-a", name: "Ana", memberColor: "sand" as const },
  { id: "m-b", name: "Ben", memberColor: "teal" as const },
  { id: "m-c", name: "Cy", memberColor: "rose" as const },
];

const base = buildExpenseSnapshot(expense, splits, people);

describe("buildExpenseSnapshot", () => {
  it("keeps only the people it names, with null for no shares", () => {
    expect(base).toEqual({
      version: 2,
      ...expense,
      paidCurrencyCode: null,
      paidAmount: null,
      rate: null,
      splits: [
        {
          memberId: "m-a",
          individualAmount: 15,
          shares: null,
          paidIndividualAmount: null,
        },
        {
          memberId: "m-b",
          individualAmount: 15,
          shares: null,
          paidIndividualAmount: null,
        },
      ],
      people: [
        { id: "m-a", name: "Ana", color: "sand" },
        { id: "m-b", name: "Ben", color: "teal" },
      ],
    });
  });

  it("keeps the paid currency, amount, rate and typed split amounts", () => {
    const snapshot = buildExpenseSnapshot(
      { ...expense, paidCurrencyCode: "EUR", paidAmount: 20, rate: 1.5 },
      [{ ...splits[0], paidIndividualAmount: 10 }, splits[1]],
      people,
    );

    expect(snapshot).toMatchObject({
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate: 1.5,
    });
    expect(snapshot.splits.map((s) => s.paidIndividualAmount)).toEqual([
      10,
      null,
    ]);
  });

  it("keeps a payer who is not in the split", () => {
    const snapshot = buildExpenseSnapshot(
      { ...expense, paidByMemberId: "m-c" },
      splits,
      people,
    );

    expect(snapshot.people.map((p) => p.id)).toEqual(["m-a", "m-b", "m-c"]);
  });
});

describe("isSnapshotChanged", () => {
  const changed = (
    fields: Partial<typeof expense> | Record<string, unknown>,
    nextSplits = splits,
  ) =>
    isSnapshotChanged(
      base,
      buildExpenseSnapshot({ ...expense, ...fields }, nextSplits, people),
    );

  it("is false for identical inputs", () => {
    expect(changed({})).toBe(false);
  });

  it.each([
    ["amount", { amount: 31 }],
    ["description", { description: "Lunch" }],
    ["activityId", { activityId: "transport" }],
    ["date", { date: "2026-10-13" }],
    ["splitMethod", { splitMethod: "amounts" }],
    ["paidByMemberId", { paidByMemberId: "m-b" }],
    ["paidCurrencyCode", { paidCurrencyCode: "EUR" }],
    ["paidAmount", { paidAmount: 20 }],
    ["rate", { rate: 1.5 }],
  ])("is true when only %s differs", (_field, fields) => {
    expect(changed(fields)).toBe(true);
  });

  it("is false for the same splits in another order", () => {
    expect(changed({}, [splits[1], splits[0]])).toBe(false);
  });

  it.each([
    ["one split amount", [splits[0], { ...splits[1], individualAmount: 14 }]],
    ["one share count", [splits[0], { ...splits[1], shares: 2 }]],
    ["one split person", [splits[0], { ...splits[1], memberId: "m-c" }]],
    ["one split fewer", [splits[0]]],
    [
      "one typed paid amount",
      [splits[0], { ...splits[1], paidIndividualAmount: 8 }],
    ],
  ])("is true for %s", (_label, nextSplits) => {
    expect(changed({}, nextSplits)).toBe(true);
  });

  it("is true when only the rate differs on a euro expense", () => {
    const euros = { ...expense, paidCurrencyCode: "EUR", paidAmount: 20 };

    expect(
      isSnapshotChanged(
        buildExpenseSnapshot({ ...euros, rate: 162 }, splits, people),
        buildExpenseSnapshot({ ...euros, rate: 162.001 }, splits, people),
      ),
    ).toBe(true);
  });

  it("is false when only a person was renamed", () => {
    const renamed = people.map((p) => ({ ...p, name: `${p.name}!` }));

    expect(
      isSnapshotChanged(base, buildExpenseSnapshot(expense, splits, renamed)),
    ).toBe(false);
  });

  it("treats an empty description as none", () => {
    expect(
      isSnapshotChanged(
        buildExpenseSnapshot({ ...expense, description: "" }, splits, []),
        buildExpenseSnapshot({ ...expense, description: null }, splits, []),
      ),
    ).toBe(false);
  });
});
