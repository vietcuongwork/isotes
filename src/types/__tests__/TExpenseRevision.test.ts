import { expenseSnapshotSchema } from "../TExpenseRevision";

const snapshot = {
  version: 1,
  amount: 24800,
  description: "Dinner",
  activityId: "food",
  date: "2026-10-12",
  splitMethod: "equally",
  paidByMemberId: "m-you",
  splits: [{ memberId: "m-you", individualAmount: 24800, shares: null }],
  people: [{ id: "m-you", name: "You", color: "sand" }],
};

describe("expenseSnapshotSchema", () => {
  it("parses a full v1 snapshot", () => {
    expect(expenseSnapshotSchema.parse(snapshot)).toEqual(snapshot);
  });

  it.each([
    ["missing splits", { ...snapshot, splits: undefined }],
    ["version 2", { ...snapshot, version: 2 }],
    [
      "an unknown color",
      { ...snapshot, people: [{ id: "m-you", name: "You", color: "mud" }] },
    ],
  ])("rejects %s", (_label, value) => {
    expect(expenseSnapshotSchema.safeParse(value).success).toBe(false);
  });
});
