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
  it("parses a full v1 snapshot as version 2, paid in the trip currency", () => {
    expect(expenseSnapshotSchema.parse(snapshot)).toEqual({
      ...snapshot,
      version: 2,
      paidCurrencyCode: null,
      paidAmount: null,
      rate: null,
      splits: [
        {
          memberId: "m-you",
          individualAmount: 24800,
          shares: null,
          paidIndividualAmount: null,
        },
      ],
    });
  });

  it.each([
    ["missing splits", { ...snapshot, splits: undefined }],
    ["version 2 without its paid fields", { ...snapshot, version: 2 }],
    ["version 3", { ...snapshot, version: 3 }],
    [
      "an unknown color",
      { ...snapshot, people: [{ id: "m-you", name: "You", color: "mud" }] },
    ],
  ])("rejects %s", (_label, value) => {
    expect(expenseSnapshotSchema.safeParse(value).success).toBe(false);
  });
});
