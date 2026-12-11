import { ACTIVITIES } from "@/domain/activities";
import { formatPersonNet } from "@/domain/tripFormat";
import {
  canRemovePerson,
  formatNetBadge,
  formatPersonSummary,
  getPersonExpenses,
  getPersonSummaries,
} from "@/features/people/helpers/peopleHelpers";
import { Expense, Member, Split } from "@/types/TExpense";
import { roundToDecimals } from "@/utils/currency";

const person = (id: string, isOwner = false): Member => ({
  id,
  tripId: "t1",
  name: id,
  isOwner,
  memberColor: "sand",
  paymentQr: null,
  createdAt: 100,
});
const split = (memberId: string, individualAmount: number): Split => ({
  id: `s-${memberId}`,
  expenseId: "e",
  memberId,
  individualAmount,
  shares: null,
  paidIndividualAmount: null,
});
const expense = (
  id: string,
  paidByMemberId: string,
  amount: number,
  splits: Split[],
  date = "2026-11-09",
  createdAt = 0,
): Expense => ({
  id,
  tripId: "t1",
  paidByMemberId,
  amount,
  description: id,
  activity: ACTIVITIES[0],
  date,
  splitMethod: "equally",
  createdAt,
  splits,
  paid: null,
});

describe("getPersonSummaries", () => {
  it("puts You first when createdAt ties, and keeps the rest in order", () => {
    const ids = getPersonSummaries(
      [person("mai"), person("you", true), person("linh")],
      [],
      [],
    ).map((p) => p.id);
    expect(ids).toEqual(["you", "mai", "linh"]);
  });

  it("counts a payer who isn't in the split", () => {
    const taxi = expense("taxi", "mai", 30, [
      split("you", 15),
      split("linh", 15),
    ]);
    const mai = getPersonSummaries(
      [person("you", true), person("mai")],
      [taxi],
      [],
    )[1];
    expect(mai.expenseCount).toBe(1);
  });

  it("counts a payer who is also in the split once", () => {
    const lunch = expense("lunch", "you", 20, [
      split("you", 10),
      split("mai", 10),
    ]);
    expect(
      getPersonSummaries([person("you", true)], [lunch], [])[0].expenseCount,
    ).toBe(1);
  });

  it("gives nets that sum to zero after rounding", () => {
    const dinner = expense("dinner", "you", 10, [
      split("you", 3.34),
      split("mai", 3.33),
      split("linh", 3.33),
    ]);
    const nets = getPersonSummaries(
      [person("you", true), person("mai"), person("linh")],
      [dinner],
      [],
    ).map((p) => p.net);
    expect(
      roundToDecimals(
        nets.reduce((a, b) => a + b, 0),
        2,
      ),
    ).toBe(0);
  });

  it("gives a member with only a payment its net and paymentCount", () => {
    const tom = getPersonSummaries(
      [person("you", true), person("tom")],
      [],
      [{ fromMemberId: "tom", toMemberId: "you", amount: 3_000 }],
    )[1];
    expect(tom.expenseCount).toBe(0);
    expect(tom.paymentCount).toBe(1);
    expect(tom.net).toBe(3_000);
    expect(canRemovePerson(tom)).toBe(false);
  });
});

describe("getPersonExpenses", () => {
  const taxi = expense("taxi", "mai", 30, [
    split("you", 15),
    split("linh", 15),
  ]);
  const lunch = expense("lunch", "you", 20, [
    split("you", 10),
    split("mai", 10),
  ]);

  it("lists a payer who isn't in the split with a share of 0", () => {
    const rows = getPersonExpenses("mai", [taxi]);
    expect(rows.map((r) => [r.id, r.share])).toEqual([["taxi", 0]]);
  });

  it("lists a split member who didn't pay with their individualAmount", () => {
    const rows = getPersonExpenses("linh", [taxi]);
    expect(rows.map((r) => [r.id, r.share])).toEqual([["taxi", 15]]);
  });

  it("leaves out an expense the person is in neither as payer nor in the split", () => {
    expect(getPersonExpenses("ben", [taxi, lunch])).toEqual([]);
  });

  it("lists a payer who is also in the split once, with their split amount", () => {
    const rows = getPersonExpenses("you", [lunch]);
    expect(rows.map((r) => [r.id, r.share])).toEqual([["lunch", 10]]);
  });

  it("orders by date descending, then createdAt descending within a day", () => {
    const older = expense(
      "older",
      "you",
      5,
      [split("you", 5)],
      "2026-11-08",
      5,
    );
    const earlyToday = expense(
      "early",
      "you",
      5,
      [split("you", 5)],
      "2026-11-10",
      1,
    );
    const lateToday = expense(
      "late",
      "you",
      5,
      [split("you", 5)],
      "2026-11-10",
      9,
    );
    const ids = getPersonExpenses("you", [older, earlyToday, lateToday]).map(
      (r) => r.id,
    );
    expect(ids).toEqual(["late", "early", "older"]);
  });
});

describe("formatNetBadge", () => {
  it.each([
    ["owe", "−¥6,200", "¥6,200", "owes", "Owes ¥6,200"],
    ["get", "+¥12,300", "¥12,300", "gets back", "Gets back ¥12,300"],
    ["owe", "−¥6,200", "¥6,200", "you owe", "You owe ¥6,200"],
    ["get", "+¥12,300", "¥12,300", "you get back", "You get back ¥12,300"],
    ["square", "¥0", "¥0", "all square", "All square"],
  ] as const)("%s, %s, %s reads %s", (tone, amount, money, word, expected) => {
    expect(formatNetBadge({ tone, amount, money, word })).toEqual({
      tone,
      text: expected,
    });
  });

  it("gives no badge to a person with no expenses", () => {
    expect(
      formatNetBadge({ tone: "empty", amount: "", money: "", word: "" }),
    ).toBeNull();
  });
});

describe("formatPersonSummary", () => {
  const currency = { symbol: "¥", decimalDigits: 0 };

  it("says no expenses yet, with an empty net, for a person with none", () => {
    const summary = formatPersonSummary(
      { net: 0, expenseCount: 0, paymentCount: 0, isOwner: false },
      currency,
    );
    expect(summary.count).toBe("No expenses yet");
    expect(summary.net.tone).toBe("empty");
  });

  it("shows the net of a person with only a payment", () => {
    const summary = formatPersonSummary(
      { net: 3_000, expenseCount: 0, paymentCount: 1, isOwner: false },
      currency,
    );
    expect(summary.count).toBe("No expenses yet");
    expect(summary.net.tone).toBe("get");
  });

  it.each([
    [1, "1 expense"],
    [2, "2 expenses"],
  ])("counts %p expense(s) as %s", (expenseCount, count) => {
    expect(
      formatPersonSummary(
        { net: 100, expenseCount, paymentCount: 0, isOwner: false },
        currency,
      ).count,
    ).toBe(count);
  });

  it.each([true, false])(
    "returns formatPersonNet's net, isOwner %p",
    (isOwner) => {
      const person = { net: -6200, expenseCount: 2, paymentCount: 0, isOwner };
      expect(formatPersonSummary(person, currency).net).toEqual(
        formatPersonNet({
          ...person,
          decimalDigits: 0,
          symbol: "¥",
        }),
      );
    },
  );
});

describe("canRemovePerson", () => {
  it.each([
    [true, 0, 0, false], // You, even with no expenses
    [false, 0, 0, true],
    [false, 1, 0, false], // paid for or in the split of one expense
    [false, 0, 1, false], // sent or received one payment
  ])(
    "isOwner %p, expenseCount %p, paymentCount %p",
    (isOwner, expenseCount, paymentCount, expected) => {
      expect(canRemovePerson({ isOwner, expenseCount, paymentCount })).toBe(
        expected,
      );
    },
  );
});
