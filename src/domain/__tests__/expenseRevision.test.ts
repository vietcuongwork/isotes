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
      version: 1,
      ...expense,
      splits: [
        { memberId: "m-a", individualAmount: 15, shares: null },
        { memberId: "m-b", individualAmount: 15, shares: null },
      ],
      people: [
        { id: "m-a", name: "Ana", color: "sand" },
        { id: "m-b", name: "Ben", color: "teal" },
      ],
    });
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
  ])("is true for %s", (_label, nextSplits) => {
    expect(changed({}, nextSplits)).toBe(true);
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
