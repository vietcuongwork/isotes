import {
  transformExpenseRevisionRow,
  transformExpenseRow,
} from "../transforms";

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

describe("transformExpenseRow", () => {
  const expenseRow = {
    id: "e-a",
    tripId: "t-a",
    paidByMemberId: "m-a",
    amount: 3240,
    description: null,
    activityId: "food",
    date: "2026-12-07",
    splitMethod: "equally" as const,
    createdAt: 1000,
    paidCurrencyCode: null,
    paidAmount: null,
    rate: null,
    splits: [],
  };

  afterEach(() => jest.restoreAllMocks());

  it("reads a row paid in euros as the euro lens", () => {
    const expense = transformExpenseRow({
      ...expenseRow,
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate: 162,
    });

    expect(expense.paid?.currency.code).toBe("EUR");
    expect(expense.paid?.amount).toBe(20);
    expect(expense.paid?.rate).toBe(162);
    expect(expense.amount).toBe(3240);
  });

  it("reads a row with no paid columns as paid in the trip currency", () => {
    expect(transformExpenseRow(expenseRow).paid).toBeNull();
  });

  it("reads an unknown paid code as the trip currency and warns", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    const expense = transformExpenseRow({
      ...expenseRow,
      paidCurrencyCode: "XXX",
      paidAmount: 20,
      rate: 162,
    });

    expect(expense.paid).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      "[transforms] unknown paid currency",
      "e-a",
      "XXX",
    );
  });
});
