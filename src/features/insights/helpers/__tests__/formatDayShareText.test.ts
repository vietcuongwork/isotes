import { ACTIVITIES } from "@/domain/activities";
import { formatDayShareText } from "@/features/insights/helpers/formatDayShareText";
import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";

const EUR: Currency = {
  name: "Euro",
  code: "EUR",
  symbol: "€",
  decimalDigits: 2,
};

function makeExpense(
  id: string,
  date: string,
  amount: number,
  activityId: string,
  description: string,
): Expense {
  const activity = ACTIVITIES.find((item) => item.id === activityId);
  if (!activity) throw new Error(`no activity ${activityId}`);
  return {
    id,
    tripId: "trip",
    paidByMemberId: "you",
    amount,
    description,
    activity,
    date,
    splitMethod: "amounts",
    createdAt: 0,
    splits: [],
    paid: null,
  };
}

// The dayprev fixture in the order the query lists it: date desc, createdAt desc
const AIRPORT_BUS: Expense = {
  ...makeExpense("bus", "2026-11-20", 10, "transport", "Airport bus"),
  paid: {
    currency: { name: "US Dollar", code: "USD", symbol: "$", decimalDigits: 2 },
    amount: 12.5,
    rate: 0.8,
  },
};
const TRIP_EXPENSES = [
  makeExpense("coffee", "2026-11-22", 15, "food", "Coffee"),
  makeExpense("hotel", "2026-11-21", 100, "lodging", "Hotel"),
  makeExpense("atm", "2026-11-20", 5, "fees", "ATM fee"),
  AIRPORT_BUS,
  makeExpense("market", "2026-11-20", 20, "groceries", "Market"),
  makeExpense("taxi", "2026-11-20", 30, "transport", "Taxi"),
  makeExpense("lunch", "2026-11-20", 30, "food", "Lunch"),
  makeExpense("boat", "2026-11-20", 40, "activities", "Boat tour"),
  makeExpense("dinner", "2026-11-20", 50, "food", "Dinner at Ramiro"),
];

function shareText(dateId: string) {
  return formatDayShareText({
    tripName: "Lisbon",
    dateId,
    expenses: TRIP_EXPENSES,
    currency: EUR,
  });
}

describe("formatDayShareText", () => {
  it("lists every expense of the day, biggest first, with no payer", () => {
    const lines = shareText("2026-11-20").split("\n");
    expect(lines).toEqual([
      "Lisbon · Fri, Nov 20",
      "€185.00 over 7 expenses",
      "Dinner at Ramiro €50.00",
      "Boat tour €40.00",
      "Taxi €30.00",
      "Lunch €30.00",
      "Market €20.00",
      "Airport bus €10.00",
      "ATM fee €5.00",
    ]);
    expect(shareText("2026-11-20")).not.toContain("paid");
  });

  it("reads one expense in the singular", () => {
    expect(shareText("2026-11-21")).toBe(
      "Lisbon · Sat, Nov 21\n€100.00 over 1 expense\nHotel €100.00",
    );
  });
});
