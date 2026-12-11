import {
  transformExpenseRevisionRow,
  transformExpensePhotoRow,
  transformExpenseRow,
  transformMemberRow,
  transformPaymentRow,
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
// The same snapshot as version 2 reads it: paid in the trip currency
const snapshotV2 = {
  ...snapshot,
  version: 2,
  paidCurrencyCode: null,
  paidAmount: null,
  rate: null,
  splits: [
    {
      memberId: "m-a",
      individualAmount: 12,
      shares: null,
      paidIndividualAmount: null,
    },
  ],
};

describe("transformExpenseRevisionRow", () => {
  afterEach(() => jest.restoreAllMocks());

  it("maps every field of a valid row", () => {
    expect(transformExpenseRevisionRow(row)).toEqual({
      id: "r1",
      expenseId: "e-a",
      createdAt: 1000,
      snapshot: snapshotV2,
    });
  });

  it("reads a stored version 1 snapshot as version 2 with the paid fields null", () => {
    expect(transformExpenseRevisionRow(row)?.snapshot).toEqual(snapshotV2);
  });

  it("round-trips a version 2 snapshot paid in euros", () => {
    const euros = {
      ...snapshotV2,
      amount: 3240,
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate: 162,
      splitMethod: "amounts",
      splits: [
        {
          memberId: "m-a",
          individualAmount: 3240,
          shares: null,
          paidIndividualAmount: 20,
        },
      ],
    };

    expect(
      transformExpenseRevisionRow({ ...row, snapshot: euros })?.snapshot,
    ).toEqual(euros);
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

describe("transformPaymentRow", () => {
  const paymentRow = {
    id: "p1",
    tripId: "t1",
    fromMemberId: "m-tom",
    toMemberId: "m-you",
    amount: 9200,
    method: "cash" as const,
    note: "Taxi money",
    date: "2026-12-09",
    createdAt: 1765238400,
  };

  it("maps every field of a row", () => {
    expect(transformPaymentRow(paymentRow)).toEqual({
      id: "p1",
      tripId: "t1",
      fromMemberId: "m-tom",
      toMemberId: "m-you",
      amount: 9200,
      method: "cash",
      note: "Taxi money",
      date: "2026-12-09",
      createdAt: 1765238400,
    });
  });

  it("keeps a missing note as null", () => {
    expect(transformPaymentRow({ ...paymentRow, note: null }).note).toBeNull();
  });
});

describe("transformMemberRow", () => {
  const memberRow = {
    id: "m-a",
    tripId: "t1",
    name: "Ana",
    isOwner: false,
    memberColor: "sand" as const,
    createdAt: 1000,
  };

  it("carries the payment QR text, or null", () => {
    expect(
      transformMemberRow({ ...memberRow, paymentQr: "abc" }).paymentQr,
    ).toBe("abc");
    expect(
      transformMemberRow({ ...memberRow, paymentQr: null }).paymentQr,
    ).toBeNull();
  });
});

describe("transformExpensePhotoRow", () => {
  it("keeps the four app fields and drops createdAt", () => {
    expect(
      transformExpensePhotoRow({
        id: "p1",
        expenseId: "e1",
        position: 2,
        fileName: "p1.jpg",
        createdAt: 1700000000,
      }),
    ).toEqual({ id: "p1", expenseId: "e1", position: 2, fileName: "p1.jpg" });
  });
});
