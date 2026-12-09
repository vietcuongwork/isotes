import { ACTIVITIES } from "@/domain/activities";
import { getPaymentHistory } from "@/domain/paymentHistory";
import { Expense, Split } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";

const split = (memberId: string, individualAmount: number): Split => ({
  id: `s-${memberId}`,
  expenseId: "e1",
  memberId,
  individualAmount,
  shares: null,
  paidIndividualAmount: null,
});

// "you" pays and splits equally between you, tom and mai
const dinner = (
  amount: number,
  date: string,
  createdAt = 0,
  id = "e1",
): Expense => ({
  id,
  tripId: "t1",
  paidByMemberId: "you",
  amount,
  description: "Dinner",
  activity: ACTIVITIES[0],
  date,
  splitMethod: "equally",
  createdAt,
  splits: [
    split("you", amount / 3),
    split("tom", amount / 3),
    split("mai", amount / 3),
  ],
  paid: null,
});

const pay = (
  id: string,
  amount: number,
  date: string,
  createdAt: number,
  from = "tom",
  to = "you",
): TPayment => ({
  id,
  tripId: "t1",
  fromMemberId: from,
  toMemberId: to,
  amount,
  method: "cash",
  note: null,
  date,
  createdAt,
});

const history = (expenses: Expense[], payments: TPayment[], memberId = "tom") =>
  getPaymentHistory({ expenses, payments, memberId, decimalDigits: 0 });

describe("getPaymentHistory", () => {
  it("orders newest first, with the expense before payments on one date", () => {
    // The expense has the latest createdAt, yet still comes first on its date
    const result = history(
      [dinner(9_000, "2026-10-09", 99)],
      [pay("p2", 500, "2026-10-09", 20), pay("p1", 1_000, "2026-10-09", 10)],
    );

    expect(result.entries.map((e) => e.payment.id)).toEqual(["p2", "p1"]);
    expect(result.entries.map((e) => e.afterNet)).toEqual([-1_500, -2_000]);
  });

  it("gives each sent entry its after net: left, square, gets back", () => {
    const result = history(
      [dinner(9_000, "2026-10-09")],
      [
        pay("p1", 1_000, "2026-10-10", 1),
        pay("p2", 2_000, "2026-10-11", 2),
        pay("p3", 500, "2026-10-12", 3),
      ],
    );

    expect(result.entries.map((e) => e.afterNet)).toEqual([500, 0, -2_000]);
    expect(result.entries.map((e) => e.role)).toEqual(["sent", "sent", "sent"]);
  });

  it("totals sent and got, and gives a got entry no after net", () => {
    const result = history(
      [dinner(9_000, "2026-10-09")],
      [
        pay("p1", 1_000, "2026-10-10", 1, "tom", "you"),
        pay("p2", 200, "2026-10-11", 2, "you", "mai"),
      ],
      "you",
    );

    expect(result.sent).toBe(200);
    expect(result.got).toBe(1_000);
    const byId = Object.fromEntries(
      result.entries.map((e) => [e.payment.id, e]),
    );
    expect(byId.p1).toMatchObject({ role: "got", afterNet: null });
    expect(byId.p2).toMatchObject({ role: "sent", afterNet: 5_200 });
  });

  it("sets the badge to the latest date an owing net reached zero", () => {
    const result = history(
      [dinner(9_000, "2026-10-09")],
      [pay("p1", 3_000, "2026-10-10", 1)],
    );

    expect(result.squareOn).toBe("2026-10-10");
    expect(result.owingAgainSince).toBeNull();
  });

  it("sets owing again to the first event that put them back in debt", () => {
    const result = history(
      [dinner(9_000, "2026-10-09"), dinner(6_000, "2026-10-12", 0, "e2")],
      [pay("p1", 3_000, "2026-10-10", 1)],
    );

    expect(result.squareOn).toBe("2026-10-10");
    expect(result.owingAgainSince).toBe("2026-10-12");
  });

  it("gives no badge to someone who was owed money and reached zero", () => {
    const result = history(
      [dinner(9_000, "2026-10-09")],
      [
        pay("p1", 3_000, "2026-10-10", 1, "tom", "you"),
        pay("p2", 3_000, "2026-10-11", 2, "mai", "you"),
      ],
      "you",
    );

    expect(result.squareOn).toBeNull();
    expect(result.owingAgainSince).toBeNull();
  });

  it("keeps the badge, with no second line, once they are owed money", () => {
    const result = history(
      [dinner(9_000, "2026-10-09")],
      [pay("p1", 3_000, "2026-10-10", 1), pay("p2", 500, "2026-10-11", 2)],
    );

    expect(result.squareOn).toBe("2026-10-10");
    expect(result.owingAgainSince).toBeNull();
  });

  it("changes later after lines when an older payment's amount is edited", () => {
    const expenses = [dinner(9_000, "2026-10-09")];
    const later = pay("p2", 500, "2026-10-11", 2);
    const before = history(expenses, [
      pay("p1", 1_000, "2026-10-10", 1),
      later,
    ]);
    const after = history(expenses, [pay("p1", 400, "2026-10-10", 1), later]);

    expect(before.entries[0].afterNet).toBe(-1_500);
    expect(after.entries[0].afterNet).toBe(-2_100);
  });

  it("takes the later date when an owing net reaches zero twice", () => {
    const result = history(
      [dinner(9_000, "2026-10-09"), dinner(6_000, "2026-10-12", 0, "e2")],
      [pay("p1", 3_000, "2026-10-10", 1), pay("p2", 2_000, "2026-10-13", 2)],
    );

    expect(result.squareOn).toBe("2026-10-13");
    expect(result.owingAgainSince).toBeNull();
  });

  it("drops the badge when the payment that squared them is deleted", () => {
    const expenses = [dinner(9_000, "2026-10-09")];
    const later = pay("p2", 500, "2026-10-11", 2);
    const before = history(expenses, [
      pay("p1", 2_500, "2026-10-10", 1),
      later,
    ]);
    const after = history(expenses, [later]);

    expect(before.squareOn).toBe("2026-10-11");
    expect(after.squareOn).toBeNull();
  });

  it("drops a deleted payment out of the entries and later lines", () => {
    const expenses = [dinner(9_000, "2026-10-09")];
    const result = history(expenses, [pay("p2", 500, "2026-10-11", 2)]);

    expect(result.entries.map((e) => e.payment.id)).toEqual(["p2"]);
    expect(result.entries[0].afterNet).toBe(-2_500);
  });
});
