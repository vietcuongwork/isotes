import { ACTIVITIES } from "@/domain/activities";
import {
  getBalanceView,
  getOpenMemberId,
} from "@/features/balance/helpers/getBalanceView";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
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
  paymentQr: null,
  createdAt: 0,
});

const NOW = new Date(2026, 11, 9);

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
      payments: [],
      now: NOW,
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
      payments: [],
      now: NOW,
    });

    expect(view.transfers.map((t) => t.sentence)).toEqual(["You pay Linh"]);
    expect(view.chip).toEqual({ tone: "owe", text: "You owe ¥2,100" });
  });

  it("shows no chip and no transfers before any expense", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: [],
      currency: JPY,
      payments: [],
      now: NOW,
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
      payments: [],
      now: NOW,
    });

    expect(view.chip).toBeNull();
  });

  it("counts one expense in the singular", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: [expense("e1", "y", 3_000, { y: 1_500, m: 1_500 })],
      currency: JPY,
      payments: [],
      now: NOW,
    });

    expect(view.subtitle).toBe("¥3,000 across 1 expense");
  });
});

describe("getBalanceView people", () => {
  const rows = (members: Member[], expenses: Expense[]) =>
    getBalanceView({ members, expenses, currency: JPY, payments: [], now: NOW })
      .people;

  it("lists people in People tab order with their words and signs", () => {
    // Nets: You +1,000, Mai 0, Linh −1,000
    const people = rows(
      [mai, you, linh],
      [expense("e1", "y", 1_000, { l: 1_000 })],
    );

    expect(
      people.map((p) => [p.member.id, p.tone, p.amount, p.word, p.label]),
    ).toEqual([
      ["y", "get", "+¥1,000", "gets back", "You, gets back ¥1,000"],
      ["m", "square", "¥0", "square", "Mai, square"],
      ["l", "owe", "−¥1,000", "owes", "Linh, owes ¥1,000"],
    ]);
  });

  it("scales bars to the largest net, 0 when square", () => {
    // Nets: You +2,000, Mai −1,000, Linh −1,000, Tom 0
    const people = rows(
      [you, mai, linh, tom],
      [expense("e1", "y", 2_000, { m: 1_000, l: 1_000 })],
    );

    expect(people.map((p) => p.barWidth)).toEqual([32, 16, 16, 0]);
  });

  it("keeps a small nonzero net visible at the minimum width", () => {
    // Nets: You +100,000, Mai −99,999, Linh −1
    const people = rows(
      [you, mai, linh],
      [expense("e1", "y", 100_000, { m: 99_999, l: 1 })],
    );

    expect(people.map((p) => p.barWidth)).toEqual([32, 32, 4]);
  });

  it("reads float dust as square with no bar", () => {
    const people = rows(
      [you, mai],
      [expense("e1", "y", 0.1 + 0.2, { y: 0.3 })],
    );

    expect(people.map((p) => [p.tone, p.amount, p.barWidth])).toEqual([
      ["square", "¥0", 0],
      ["square", "¥0", 0],
    ]);
  });

  it("takes the payer's net from their own split row", () => {
    // ¥1,000 split three ways: the payer's row holds the leftover yen
    const people = rows(
      [you, mai, linh],
      [expense("e1", "y", 1_000, { y: 334, m: 333, l: 333 })],
    );

    expect(people.map((p) => p.amount)).toEqual(["+¥666", "−¥333", "−¥333"]);
  });
});

describe("getBalanceView paid and share line", () => {
  const rows = (members: Member[], expenses: Expense[]) =>
    getBalanceView({ members, expenses, currency: JPY, payments: [], now: NOW })
      .people;

  it("sums what each person paid and their share", () => {
    // A ¥3,000 by You, B ¥3,000 by Mai, both split three ways
    const people = rows(
      [you, mai, linh],
      [
        expense("a", "y", 3_000, { y: 1_000, m: 1_000, l: 1_000 }),
        expense("b", "m", 3_000, { y: 1_000, m: 1_000, l: 1_000 }),
      ],
    );

    expect(people.map((p) => p.detail)).toEqual([
      "Paid ¥3,000 · share ¥2,000",
      "Paid ¥3,000 · share ¥2,000",
      "Paid ¥0 · share ¥2,000",
    ]);
  });

  it("reads zero for a member in no expense", () => {
    const people = rows(
      [you, mai, tom],
      [expense("a", "y", 1_000, { y: 500, m: 500 })],
    );

    expect(people[2].detail).toBe("Paid ¥0 · share ¥0");
  });
});

describe("getOpenMemberId", () => {
  const people = getBalanceView({
    members: [you, mai],
    expenses: [],
    currency: JPY,
    payments: [],
    now: NOW,
  }).people;

  it("keeps the open id while a row has that member", () => {
    expect(getOpenMemberId(people, "m")).toBe("m");
  });

  it("closes the row when its member was removed", () => {
    expect(getOpenMemberId(people, "l")).toBeNull();
  });

  it("stays closed when nothing is open", () => {
    expect(getOpenMemberId(people, null)).toBeNull();
  });
});

describe("getBalanceView body", () => {
  const body = (members: Member[], expenses: Expense[]) =>
    getBalanceView({ members, expenses, currency: JPY, payments: [], now: NOW })
      .body;

  it("is oneMember for one person with no expenses", () => {
    expect(body([you], [])).toEqual({ kind: "oneMember" });
  });

  it("is oneMember for one person whatever the expenses", () => {
    expect(body([you], [expense("a", "y", 1_000, { y: 1_000 })])).toEqual({
      kind: "oneMember",
    });
  });

  it("is noExpenses for two or more people and no expense", () => {
    expect(body([you, mai, linh], [])).toEqual({ kind: "noExpenses" });
  });

  it("is allSquare with the folded label when every rounded net is 0", () => {
    const view = getBalanceView({
      members: [you, mai, linh],
      // A by You, B by Mai, C by Linh, each ¥3,000 split three ways
      expenses: [
        expense("a", "y", 3_000, { y: 1_000, m: 1_000, l: 1_000 }),
        expense("b", "m", 3_000, { y: 1_000, m: 1_000, l: 1_000 }),
        expense("c", "l", 3_000, { y: 1_000, m: 1_000, l: 1_000 }),
      ],
      currency: JPY,
      payments: [],
      now: NOW,
    });

    expect(view.body).toEqual({
      kind: "allSquare",
      foldedLabel: "3 people, all square",
      paymentCount: 0,
    });
    expect(view.people.map((p) => p.label)).toEqual([
      "You, square",
      "Mai, square",
      "Linh, square",
    ]);
  });

  it("is balances when someone still owes", () => {
    expect(
      body([you, mai], [expense("a", "y", 1_000, { y: 500, m: 500 })]),
    ).toEqual({ kind: "balances" });
  });
});

describe("getBalanceView with payments", () => {
  const payment = (
    fromMemberId: string,
    toMemberId: string,
    amount: number,
  ): TPayment => ({
    id: `${fromMemberId}-${toMemberId}-${amount}`,
    tripId: "t1",
    fromMemberId,
    toMemberId,
    amount,
    method: "cash",
    note: null,
    date: "2026-12-09",
    createdAt: 0,
  });
  // You paid ¥1,000 split evenly, so Mai pays you ¥500
  const lunch = [expense("a", "y", 1_000, { y: 500, m: 500 })];

  it("is allSquare with the payment count once the only transfer is paid in full", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: lunch,
      currency: JPY,
      payments: [payment("m", "y", 500)],
      now: NOW,
    });

    expect(view.transfers).toEqual([]);
    expect(view.body).toEqual({
      kind: "allSquare",
      foldedLabel: "2 people, all square",
      paymentCount: 1,
    });
  });

  it("keeps the row with the remainder after a partial payment", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: lunch,
      currency: JPY,
      payments: [payment("m", "y", 200)],
      now: NOW,
    });

    expect(view.transfers.map((t) => [t.sentence, t.amount])).toEqual([
      ["Mai pays you", "¥300"],
    ]);
  });

  it("is balances, not noExpenses, when only payments are left", () => {
    const view = getBalanceView({
      members: [you, mai],
      expenses: [],
      currency: JPY,
      payments: [payment("m", "y", 500)],
      now: NOW,
    });

    expect(view.body).toEqual({ kind: "balances" });
    expect(view.transfers.map((t) => [t.sentence, t.amount])).toEqual([
      ["You pay Mai", "¥500"],
    ]);
  });

  it("gives each row its amount as a number", () => {
    const view = getBalanceView({
      members: [mai, linh, you, tom],
      expenses: boardExpenses,
      currency: JPY,
      payments: [],
      now: NOW,
    });

    expect(view.transfers.map((t) => t.amountValue)).toEqual([
      9_200, 4_100, 3_100,
    ]);
  });

  describe("the history on each row", () => {
    // Dinner ¥9,000 by You, split three ways, then Tom pays You ¥1,000 twice
    const dinner = expense("d", "y", 9_000, { y: 3_000, t: 3_000, m: 3_000 });
    const view = getBalanceView({
      members: [you, tom, mai],
      expenses: [dinner],
      currency: JPY,
      payments: [payment("t", "y", 1_000), payment("t", "y", 1_000)],
      now: NOW,
    });
    const row = (id: string) => view.people.find((p) => p.member.id === id)!;

    it("appends sent and got to the detail line", () => {
      expect(row("t").detail).toBe("Paid ¥0 · share ¥3,000 · sent ¥2,000");
      expect(row("y").detail).toBe("Paid ¥9,000 · share ¥3,000 · got ¥2,000");
      expect(row("m").detail).toBe("Paid ¥0 · share ¥3,000");
    });

    it("offers Record a payment only on an owing row", () => {
      expect(row("t").canRecord).toBe(true);
      expect(row("m").canRecord).toBe(true);
      expect(row("y").canRecord).toBe(false);
    });

    it("gives each row its payment history", () => {
      expect(row("t").history.rows).toHaveLength(2);
      expect(row("y").history.rows).toHaveLength(2);
      expect(row("m").history.rows).toHaveLength(0);
    });
  });
});
