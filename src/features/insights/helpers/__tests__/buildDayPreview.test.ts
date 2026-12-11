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
    paymentQr: null,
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

describe("buildDayPreview rows", () => {
  it("lists the five biggest, then counts the rest", () => {
    const friday = preview("2026-11-20");
    expect(friday.rows.map((row) => row.title)).toEqual([
      "Dinner at Ramiro",
      "Boat tour",
      "Taxi",
      "Lunch",
      "Market",
    ]);
    expect(friday.moreCount).toBe(2);
  });

  it("keeps a tie in the order the list gives it", () => {
    const lunchFirst = FRIDAY.filter((expense) => expense.id !== "taxi");
    const taxi = FRIDAY.find((expense) => expense.id === "taxi")!;
    const lunchIndex = lunchFirst.findIndex((e) => e.id === "lunch");
    const reordered = [
      ...lunchFirst.slice(0, lunchIndex + 1),
      taxi,
      ...lunchFirst.slice(lunchIndex + 1),
    ];
    expect(
      preview("2026-11-20")
        .rows.map((row) => row.title)
        .slice(2, 4),
    ).toEqual(["Taxi", "Lunch"]);
    expect(
      preview("2026-11-20", reordered)
        .rows.map((row) => row.title)
        .slice(2, 4),
    ).toEqual(["Lunch", "Taxi"]);
  });

  it("names the payer, and You for the owner", () => {
    const rows = preview("2026-11-20").rows;
    expect(rows.find((row) => row.id === "lunch")?.meta).toBe(
      "Food · You paid",
    );
    expect(rows.find((row) => row.id === "dinner")?.meta).toBe(
      "Food · Mai paid",
    );
  });

  it("shows the amount in the trip currency for an expense paid in another", () => {
    const bus: Expense = {
      ...FRIDAY.find((expense) => expense.id === "bus")!,
      date: "2026-11-21",
      paid: {
        currency: {
          name: "US Dollar",
          code: "USD",
          symbol: "$",
          decimalDigits: 2,
        },
        amount: 12.5,
        rate: 0.8,
      },
    };
    const saturday = preview("2026-11-21", [SAT_HOTEL, bus]);
    expect(saturday.rows.map((row) => row.amountText)).toEqual([
      "€100.00",
      "€10.00",
    ]);
    expect(saturday.summary.startsWith("€110.00 ")).toBe(true);
  });

  it("drops the payer when the member is missing", () => {
    const rows = preview("2026-11-20", FRIDAY).rows;
    const withoutTom = buildDayPreview({
      dateId: "2026-11-20",
      expenses: FRIDAY,
      members: MEMBERS.filter((m) => m.id !== "tom"),
      average: 100,
      currency: EUR,
    }).rows;
    expect(rows.find((row) => row.id === "taxi")?.meta).toBe(
      "Transport · Tom paid",
    );
    expect(withoutTom.find((row) => row.id === "taxi")?.meta).toBe("Transport");
  });

  it("titles an expense with no description by its activity", () => {
    const noName = { ...SUN_COFFEE, description: "" };
    expect(preview("2026-11-22", [noName]).rows[0].title).toBe("Food");
  });

  it("gives one row and no more for a single expense", () => {
    const sunday = preview("2026-11-22");
    expect(sunday.rows).toHaveLength(1);
    expect(sunday.moreCount).toBe(0);
  });
});
