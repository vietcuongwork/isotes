import { transformExpenseRevisionRow } from "../transforms";

const snapshot = {
  version: 1,
  amount: 12,
  description: null,
  activityId: "food",
  date: "2026-10-12",
  splitMethod: "equally",
  paidByMemberId: "m-a",
  splits: [{ memberId: "m-a", individualAmount: 12, shares: null }],
  people: [{ id: "m-a", name: "Ana", color: "sand" }],
};
const row = { id: "r1", expenseId: "e-a", createdAt: 1000, snapshot };

describe("transformExpenseRevisionRow", () => {
  afterEach(() => jest.restoreAllMocks());

  it("maps every field of a valid row", () => {
    expect(transformExpenseRevisionRow(row)).toEqual({
      id: "r1",
      expenseId: "e-a",
      createdAt: 1000,
      snapshot,
    });
  });

  it("returns null and warns with the id for a bad snapshot", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    expect(
      transformExpenseRevisionRow({
        ...row,
        snapshot: { ...snapshot, amount: "12" },
      }),
    ).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      "[transforms] bad revision snapshot",
      "r1",
    );
  });
});
