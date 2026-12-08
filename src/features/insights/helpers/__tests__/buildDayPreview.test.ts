import { ACTIVITIES } from "@/domain/activities";
import { buildDayPreview } from "@/features/insights/helpers/buildDayPreview";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";

const EUR: Currency = {
  name: "Euro",
  code: "EUR",
  symbol: "€",
  decimalDigits: 2,
};

function activity(id: string) {
  const found = ACTIVITIES.find((item) => item.id === id);
  if (!found) throw new Error(`no activity ${id}`);
  return found;
}

function member(id: string, name: string, isOwner = false): Member {
  return {
    id,
    tripId: "trip",
    name,
    isOwner,
    memberColor: "sand",
    createdAt: 0,
  };
}

const MEMBERS = [
  member("you", "You", true),
  member("mai", "Mai"),
  member("tom", "Tom"),
];

function makeExpense(input: {
  id: string;
  date: string;
  payer: string;
  amount: number;
  activityId: string;
  description: string;
  createdAt: number;
}): Expense {
  return {
    id: input.id,
    tripId: "trip",
    paidByMemberId: input.payer,
    amount: input.amount,
    description: input.description,
    activity: activity(input.activityId),
    date: input.date,
    splitMethod: "amounts",
    createdAt: input.createdAt,
    splits: [],
    paid: null,
  };
}

// The dayprev fixture in the order the query lists it: date desc, createdAt desc
const SAT_HOTEL = makeExpense({
  id: "hotel",
  date: "2026-11-21",
  payer: "you",
  amount: 100,
  activityId: "lodging",
  description: "Hotel",
  createdAt: 1007,
});
const SUN_COFFEE = makeExpense({
  id: "coffee",
  date: "2026-11-22",
  payer: "mai",
  amount: 15,
  activityId: "food",
  description: "Coffee",
  createdAt: 1008,
});
const FRIDAY = [
  makeExpense({
    id: "atm",
    date: "2026-11-20",
    payer: "you",
    amount: 5,
    activityId: "fees",
    description: "ATM fee",
    createdAt: 1006,
  }),
  makeExpense({
    id: "bus",
    date: "2026-11-20",
    payer: "you",
    amount: 10,
    activityId: "transport",
    description: "Airport bus",
    createdAt: 1005,
  }),
  makeExpense({
    id: "market",
    date: "2026-11-20",
    payer: "mai",
    amount: 20,
    activityId: "groceries",
    description: "Market",
    createdAt: 1004,
  }),
  makeExpense({
    id: "taxi",
    date: "2026-11-20",
    payer: "tom",
    amount: 30,
    activityId: "transport",
    description: "Taxi",
    createdAt: 1003,
  }),
  makeExpense({
    id: "lunch",
    date: "2026-11-20",
    payer: "you",
    amount: 30,
    activityId: "food",
    description: "Lunch",
    createdAt: 1002,
  }),
  makeExpense({
    id: "boat",
    date: "2026-11-20",
    payer: "tom",
    amount: 40,
    activityId: "activities",
    description: "Boat tour",
    createdAt: 1001,
  }),
  makeExpense({
    id: "dinner",
    date: "2026-11-20",
    payer: "mai",
    amount: 50,
    activityId: "food",
    description: "Dinner at Ramiro",
    createdAt: 1000,
  }),
];
const TRIP_EXPENSES = [SUN_COFFEE, SAT_HOTEL, ...FRIDAY];

function preview(dateId: string, expenses: Expense[] = TRIP_EXPENSES) {
  return buildDayPreview({
    dateId,
    expenses,
    members: MEMBERS,
    average: 100,
    currency: EUR,
  });
}

describe("buildDayPreview", () => {
  it("titles the preview with the short weekday and date", () => {
    expect(preview("2026-11-20").title).toBe("Fri, Nov 20");
  });

  it("sums the day, counts its expenses and reads the gap to average", () => {
    expect(preview("2026-11-20").summary).toBe(
      "€185.00 · 7 expenses · €85.00 above average",
    );
  });

  it("reads one expense in the singular", () => {
    expect(preview("2026-11-21").summary).toBe(
      "€100.00 · 1 expense · right on average",
    );
  });

  it("leaves other days' expenses out of the total", () => {
    expect(preview("2026-11-22").summary).toBe(
      "€15.00 · 1 expense · €85.00 below average",
    );
  });
});
