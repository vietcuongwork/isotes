import { ACTIVITIES } from "@/domain/activities";
import { getPaymentEditMode } from "@/domain/paymentEditMode";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member, Split } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";

const JPY: Currency = {
  name: "Japanese Yen",
  code: "JPY",
  symbol: "¥",
  decimalDigits: 0,
};
const member = (id: string, name: string, isOwner = false): Member => ({
  id,
  tripId: "t1",
  name,
  isOwner,
  memberColor: "sand",
  createdAt: 0,
});
const members = [member("you", "You", true), member("tom", "Tom")];

const split = (memberId: string, individualAmount: number): Split => ({
  id: `s-${memberId}`,
  expenseId: "e1",
  memberId,
  individualAmount,
  shares: null,
  paidIndividualAmount: null,
});
// You pay 9,000; Tom's share is 3,000 (Mai, not listed, takes the rest)
const dinner: Expense = {
  id: "e1",
  tripId: "t1",
  paidByMemberId: "you",
  amount: 9_000,
  description: "Dinner",
  activity: ACTIVITIES[0],
  date: "2026-12-09",
  splitMethod: "equally",
  createdAt: 0,
  splits: [split("you", 3_000), split("tom", 3_000), split("mai", 3_000)],
  paid: null,
};
const pay = (id: string, amount: number, createdAt: number): TPayment => ({
  id,
  tripId: "t1",
  fromMemberId: "tom",
  toMemberId: "you",
  amount,
  method: "cash",
  note: null,
  date: "2026-12-09",
  createdAt,
});
// Tom paid 1,000 + 1,000 + 500 + 500: square now
const payments = [
  pay("p1", 1_000, 1),
  pay("p2", 1_000, 2),
  pay("p3", 500, 3),
  pay("p4", 500, 4),
];

const modeFor = (id: string) =>
  getPaymentEditMode({
    payment: payments.find((p) => p.id === id)!,
    expenses: [dinner],
    payments,
    members,
    currency: JPY,
  });

describe("getPaymentEditMode", () => {
  it("the newest payment: Tom would owe 500 without it, and it leaves him square", () => {
    const mode = modeFor("p4");
    expect(mode?.owedWithout).toBe(500);
    expect(mode?.afterText).toBe("square");
  });

  it("the oldest payment: 1,000 without it, 2,000 left after it", () => {
    const mode = modeFor("p1");
    expect(mode?.owedWithout).toBe(1_000);
    expect(mode?.afterText).toBe("left ¥2,000");
  });

  it("is null when the payer left the trip", () => {
    const mode = getPaymentEditMode({
      payment: payments[0],
      expenses: [dinner],
      payments,
      members: [members[0]],
      currency: JPY,
    });
    expect(mode).toBeNull();
  });
});
