import { ACTIVITIES } from "@/domain/activities";
import { buildInsightsView } from "@/features/insights/helpers/buildInsightsView";
import { Expense, Member } from "@/types/TExpense";

function makeExpense(id: string, date: string, amount: number): Expense {
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount,
    description: id,
    activity: ACTIVITIES[0],
    date,
    splitMethod: "equally",
    createdAt: 0,
    splits: [],
    paid: null,
  };
}

const TODAY = "2026-10-13";
const MEMBERS: Member[] = [];

describe("buildInsightsView", () => {
  it("is empty with no expenses", () => {
    expect(
      buildInsightsView({ expenses: [], today: TODAY, members: MEMBERS }),
    ).toEqual({
      kind: "empty",
    });
  });

  it("is oneDay when every expense is on today", () => {
    const view = buildInsightsView({
      expenses: [makeExpense("a", TODAY, 100), makeExpense("b", TODAY, 300)],
      today: TODAY,
      members: MEMBERS,
    });

    expect(view.kind).toBe("oneDay");
    if (view.kind !== "oneDay") return;
    expect(view.biggest.id).toBe("b");
    expect(view.series.days).toHaveLength(1);
  });

  // The range runs to today, so one day of spending still spans two columns
  it("is oneDay when every expense is on yesterday", () => {
    const view = buildInsightsView({
      expenses: [makeExpense("a", "2026-10-12", 100)],
      today: TODAY,
      members: MEMBERS,
    });

    expect(view.kind).toBe("oneDay");
    if (view.kind !== "oneDay") return;
    expect(view.series.days).toHaveLength(2);
  });

  it("is days when spending falls on two dates", () => {
    const view = buildInsightsView({
      expenses: [
        makeExpense("a", "2026-10-12", 100),
        makeExpense("b", TODAY, 50),
      ],
      today: TODAY,
      members: MEMBERS,
    });

    expect(view.kind).toBe("days");
    if (view.kind !== "days") return;
    expect(view.biggest.id).toBe("a");
    expect(view.series.total).toBe(150);
  });

  it("adds activities, people and other currencies on two days", () => {
    const you: Member = {
      id: "you",
      tripId: "trip",
      name: "You",
      isOwner: true,
      memberColor: "periwinkle",
      paymentQr: null,
      createdAt: 1,
    };
    const food = {
      ...makeExpense("food", "2026-10-12", 30),
      activity: ACTIVITIES[1],
      splits: [
        {
          id: "s1",
          expenseId: "food",
          memberId: "you",
          individualAmount: 30,
          shares: null,
          paidIndividualAmount: null,
        },
      ],
      paid: {
        currency: {
          name: "US Dollar",
          code: "USD",
          symbol: "$",
          decimalDigits: 2,
        },
        amount: 60,
        rate: 0.5,
      },
    };
    const view = buildInsightsView({
      expenses: [makeExpense("lodging", TODAY, 70), food],
      today: TODAY,
      members: [you],
    });

    expect(view.kind).toBe("days");
    if (view.kind !== "days") return;
    expect(
      view.activities.rows.map((row) => [row.activity.id, row.percent]),
    ).toEqual([
      ["lodging", 70],
      ["food", 30],
    ]);
    expect(view.activities.more).toBeNull();
    expect(view.people.map((row) => [row.member.id, row.amount])).toEqual([
      ["you", 30],
    ]);
    expect(view.otherCurrencies).toEqual({ amount: 30, codes: ["USD"] });
  });
});
