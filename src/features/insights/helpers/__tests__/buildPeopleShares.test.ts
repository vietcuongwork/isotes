import * as fc from "fast-check";

import { ACTIVITIES } from "@/domain/activities";
import { buildPeopleShares } from "@/features/insights/helpers/buildPeopleShares";
import { Expense, Member } from "@/types/TExpense";
import { roundToDecimals } from "@/utils/currency";

function makeMember(id: string, name: string, createdAt: number): Member {
  return {
    id,
    tripId: "trip",
    name,
    isOwner: false,
    memberColor: "periwinkle",
    paymentQr: null,
    createdAt,
  };
}

function makeExpense(id: string, shares: Record<string, number>): Expense {
  const splits = Object.entries(shares).map(([memberId, individualAmount]) => ({
    id: `${id}-${memberId}`,
    expenseId: id,
    memberId,
    individualAmount,
    shares: null,
    paidIndividualAmount: null,
  }));
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount: splits.reduce((sum, split) => sum + split.individualAmount, 0),
    description: id,
    activity: ACTIVITIES[0],
    date: "2026-10-13",
    splitMethod: "amounts",
    createdAt: 0,
    splits,
    paid: null,
  };
}

// Created in this order, but named so that name order differs from it
const ZED = makeMember("zed", "Zed", 1);
const AMY = makeMember("amy", "Amy", 2);
const BO = makeMember("bo", "Bo", 3);
const ANA = makeMember("ana", "Ana", 4);

describe("buildPeopleShares", () => {
  it("sums each member's splits and sorts by amount", () => {
    const rows = buildPeopleShares({
      expenses: [
        makeExpense("a", { zed: 100, amy: 300 }),
        makeExpense("b", { amy: 100, bo: 200 }),
      ],
      members: [ZED, AMY, BO],
    });

    expect(
      rows.map(({ member, amount, widthRatio }) => [
        member.id,
        amount,
        widthRatio,
      ]),
    ).toEqual([
      ["amy", 400, 1],
      ["bo", 200, 0.5],
      ["zed", 100, 0.25],
    ]);
  });

  it("orders a tie by createdAt, not by name", () => {
    const rows = buildPeopleShares({
      expenses: [makeExpense("a", { zed: 50, amy: 50, bo: 50 })],
      members: [BO, AMY, ZED],
    });

    expect(rows.map((row) => row.member.id)).toEqual(["zed", "amy", "bo"]);
  });

  it("lists a member with no share last at 0", () => {
    const rows = buildPeopleShares({
      expenses: [makeExpense("a", { zed: 10, bo: 20 })],
      members: [ZED, AMY, BO, ANA],
    });

    expect(rows.map((row) => [row.member.id, row.amount])).toEqual([
      ["bo", 20],
      ["zed", 10],
      ["amy", 0],
      ["ana", 0],
    ]);
    expect(rows[3].widthRatio).toBe(0);
  });

  it("gives every row a widthRatio of 0 when nobody has a share", () => {
    const rows = buildPeopleShares({ expenses: [], members: [ZED, AMY] });

    expect(rows.map((row) => row.widthRatio)).toEqual([0, 0]);
  });

  it("shares add up to the total of the expense amounts", () => {
    const members = [ZED, AMY, BO, ANA];
    const shareArb = fc.array(
      fc.tuple(
        fc.constantFrom(...members.map((member) => member.id)),
        fc.integer({ min: 0, max: 10_000_000 }),
      ),
      { minLength: 1, maxLength: 4 },
    );
    fc.assert(
      fc.property(fc.array(shareArb, { maxLength: 20 }), (expensePicks) => {
        const expenses = expensePicks.map((picks, index) => {
          const shares: Record<string, number> = {};
          for (const [memberId, cents] of picks) {
            shares[memberId] = (shares[memberId] ?? 0) + cents / 100;
          }
          return makeExpense(`e${index}`, shares);
        });
        const rows = buildPeopleShares({ expenses, members });
        const sharesTotal = rows.reduce((sum, row) => sum + row.amount, 0);
        const expensesTotal = expenses.reduce(
          (sum, expense) => sum + expense.amount,
          0,
        );
        expect(roundToDecimals(sharesTotal, 2)).toBe(
          roundToDecimals(expensesTotal, 2),
        );
      }),
    );
  });
});
