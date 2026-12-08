import { ACTIVITIES } from "@/domain/activities";
import { getBalanceView } from "@/features/balance/helpers/getBalanceView";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";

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

const you = member("y", "You", true);
const mai = member("m", "Mai");
const linh = member("l", "Linh");
const tom = member("t", "Tom");

const expense = (
  id: string,
  paidByMemberId: string,
  amount: number,
  splits: Record<string, number>,
): Expense => ({
  id,
  tripId: "t1",
  paidByMemberId,
  amount,
  description: id,
  activity: ACTIVITIES[0],
  date: "2026-12-08",
  splitMethod: "amounts",
  createdAt: 0,
  splits: Object.entries(splits).map(([memberId, individualAmount]) => ({
    id: `${id}-${memberId}`,
    expenseId: id,
    memberId,
    individualAmount,
    shares: null,
    paidIndividualAmount: null,
  })),
  paid: null,
});

// Nets: You +12,300, Mai −7,200, Linh +4,100, Tom −9,200 (the board's)
const boardExpenses = [
  expense("e1", "y", 12_300, { m: 3_100, t: 9_200 }),
  expense("e2", "l", 4_100, { m: 4_100 }),
];

describe("getBalanceView", () => {
  it("lists the board's transfers in the order the match finds them", () => {
    const view = getBalanceView({
      members: [mai, linh, you, tom],
      expenses: boardExpenses,
      currency: JPY,
    });

    expect(view.transfers.map((t) => [t.key, t.sentence, t.amount])).toEqual([
      ["t-y", "Tom pays you", "¥9,200"],
      ["m-l", "Mai pays Linh", "¥4,100"],
      ["m-y", "Mai pays you", "¥3,100"],
    ]);
    expect(view.subtitle).toBe("¥16,400 across 2 expenses");
    expect(view.chip).toEqual({ tone: "get", text: "You get back ¥12,300" });
  });

  it("reads You as the payer with 'You pay'", () => {
    const view = getBalanceView({
      members: [you, linh],
      expenses: [expense("e1", "l", 2_100, { y: 2_100 })],
      currency: JPY,
    });

    expect(view.transfers.map((t) => t.sentence)).toEqual(["You pay Linh"]);
    expect(view.chip).toEqual({ tone: "owe", text: "You owe ¥2,100" });
  });

  it("shows no chip and no transfers before any expense", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: [],
      currency: JPY,
    });

    expect(view.subtitle).toBe("No expenses yet");
    expect(view.chip).toBeNull();
    expect(view.transfers).toEqual([]);
  });

  it("shows no chip when your net rounds to zero", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: [expense("e1", "m", 1_000, { m: 1_000 })],
      currency: JPY,
    });

    expect(view.chip).toBeNull();
  });

  it("counts one expense in the singular", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: [expense("e1", "y", 3_000, { y: 1_500, m: 1_500 })],
      currency: JPY,
    });

    expect(view.subtitle).toBe("¥3,000 across 1 expense");
  });
});
