import { ACTIVITIES } from "@/domain/activities";
import {
  getMemberNetForTrip,
  getTripCardState,
  PaymentFlow,
} from "@/domain/tripBalance";
import { Expense, Split } from "@/types/TExpense";

const split = (memberId: string, individualAmount: number): Split => ({
  id: `s-${memberId}`,
  expenseId: "e1",
  memberId,
  individualAmount,
  shares: null,
  paidIndividualAmount: null,
});

describe("getMemberNetForTrip", () => {
  it("gives the payer back what the others owe on an equal split", () => {
    const lodging: Expense = {
      id: "e1",
      tripId: "t1",
      paidByMemberId: "you",
      amount: 90_000,
      description: "Lodging",
      activity: ACTIVITIES[0],
      date: "2026-10-17",
      splitMethod: "equally",
      createdAt: 0,
      splits: [
        split("you", 30_000),
        split("an", 30_000),
        split("binh", 30_000),
      ],
      paid: null,
    };

    expect(getMemberNetForTrip([lodging], "you", [])).toBe(60_000);
  });

  describe("with payments", () => {
    const dinner: Expense = {
      id: "e1",
      tripId: "t1",
      paidByMemberId: "you",
      amount: 18_400,
      description: "Dinner",
      activity: ACTIVITIES[0],
      date: "2026-10-17",
      splitMethod: "equally",
      createdAt: 0,
      splits: [split("you", 9_200), split("an", 9_200)],
      paid: null,
    };
    const anPaysYou: PaymentFlow = {
      fromMemberId: "an",
      toMemberId: "you",
      amount: 3_000,
    };

    it("adds what the member sent to their net", () => {
      expect(getMemberNetForTrip([dinner], "an", [anPaysYou])).toBe(-6_200);
    });

    it("subtracts what the payee received from their net", () => {
      expect(getMemberNetForTrip([dinner], "you", [anPaysYou])).toBe(6_200);
    });

    it("reads sent minus received for a member with no expenses", () => {
      const payments: PaymentFlow[] = [
        { fromMemberId: "binh", toMemberId: "you", amount: 1_000 },
        { fromMemberId: "an", toMemberId: "binh", amount: 400 },
      ];

      expect(getMemberNetForTrip([dinner], "binh", payments)).toBe(600);
    });

    it("leaves a member in no payment unchanged", () => {
      const youPaysBinh: PaymentFlow = {
        fromMemberId: "you",
        toMemberId: "binh",
        amount: 500,
      };

      expect(getMemberNetForTrip([dinner], "an", [youPaysBinh])).toBe(-9_200);
    });
  });
});

describe("getTripCardState", () => {
  it("is empty when nothing is logged, whatever the balance", () => {
    expect(
      getTripCardState({
        expenseCount: 0,
        paymentCount: 0,
        balance: 60_000,
        decimalDigits: 0,
      }),
    ).toBe("empty");
  });

  it("is not empty when only a payment is logged", () => {
    expect(
      getTripCardState({
        expenseCount: 0,
        paymentCount: 1,
        balance: -3_000,
        decimalDigits: 0,
      }),
    ).toBe("owe");
  });

  it("is get when the others owe you", () => {
    expect(
      getTripCardState({
        expenseCount: 1,
        paymentCount: 0,
        balance: 60_000,
        decimalDigits: 0,
      }),
    ).toBe("get");
  });

  it("is owe when you owe the others", () => {
    expect(
      getTripCardState({
        expenseCount: 2,
        paymentCount: 0,
        balance: -64.5,
        decimalDigits: 2,
      }),
    ).toBe("owe");
  });

  it("is square when the balance is zero", () => {
    expect(
      getTripCardState({
        expenseCount: 1,
        paymentCount: 0,
        balance: 0,
        decimalDigits: 0,
      }),
    ).toBe("square");
  });

  // Amounts are stored as floats, so a settled trip can carry dust
  it("rounds the balance to the currency's decimals first", () => {
    const stateOf = (balance: number, decimalDigits: number) =>
      getTripCardState({
        expenseCount: 3,
        paymentCount: 0,
        balance,
        decimalDigits,
      });

    expect(stateOf(0.0000001, 2)).toBe("square");
    expect(stateOf(-0.004, 2)).toBe("square");
    expect(stateOf(0.4, 0)).toBe("square");
  });
});
