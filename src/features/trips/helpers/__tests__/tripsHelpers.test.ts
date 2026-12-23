import { ACTIVITIES } from "@/domain/activities";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import {
  formatSwitcherMeta,
  getTripCardData,
  matchesTripSearch,
} from "@/features/trips/helpers/tripsHelpers";
import { Expense, Member } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";

// tripsHelpers → expenseHelpers imports the draft store only for its dirty
// check; the real store pulls flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@/stores/useExpenseSheetStore", () => ({ draftInitialState: {} }));

describe("getTripCardData", () => {
  const member = (id: string, isOwner: boolean): Member => ({
    id,
    tripId: "t1",
    name: id,
    isOwner,
    memberColor: "sand",
    paymentQr: null,
    createdAt: 0,
  });
  // Mai paid ¥6,000 for both, so you owe her ¥3,000
  const dinner: Expense = {
    id: "dinner",
    tripId: "t1",
    paidByMemberId: "mai",
    amount: 6_000,
    description: "dinner",
    activity: ACTIVITIES[0],
    date: "2026-12-09",
    splitMethod: "equally",
    createdAt: 0,
    splits: [
      {
        id: "s1",
        expenseId: "dinner",
        memberId: "you",
        individualAmount: 3_000,
        shares: null,
        paidIndividualAmount: null,
      },
      {
        id: "s2",
        expenseId: "dinner",
        memberId: "mai",
        individualAmount: 3_000,
        shares: null,
        paidIndividualAmount: null,
      },
    ],
    paid: null,
  };
  const youPaidMai: TPayment = {
    id: "p1",
    tripId: "t1",
    fromMemberId: "you",
    toMemberId: "mai",
    amount: 3_000,
    method: "cash",
    note: null,
    date: "2026-12-09",
    createdAt: 0,
  };
  const input = (payments: TPayment[]) => ({
    trip: {
      id: "t1",
      name: "Kyoto",
      description: "",
      currency: {
        name: "Japanese Yen",
        code: "JPY",
        symbol: "¥",
        decimalDigits: 0,
      },
      createdAt: 0,
    },
    members: [member("you", true), member("mai", false)],
    expenses: [dinner],
    payments,
    lastOpenedAt: null,
  });

  it("counts what the owner sent in the balance", () => {
    expect(getTripCardData(input([])).balance).toBe(-3_000);
    const data = getTripCardData(input([youPaidMai]));
    expect(data.balance).toBe(0);
    expect(data.paymentCount).toBe(1);
  });

  it("carries when the trip was last opened, or null before any visit", () => {
    const row = {
      id: "t1",
      name: "Kyoto",
      description: null,
      currencyCode: "JPY",
      createdAt: 0,
      members: [],
      expenses: [],
      payments: [],
    };
    const lastOpenedAt = (visit: { lastOpenedAt: number } | null) =>
      getTripCardData(
        transformTripWithRelationsRow({
          ...row,
          visit: visit && { tripId: "t1", ...visit },
        }),
      ).lastOpenedAt;

    expect(lastOpenedAt({ lastOpenedAt: 1_700_000_000 })).toBe(1_700_000_000);
    expect(lastOpenedAt(null)).toBeNull();
  });
});

describe("formatSwitcherMeta", () => {
  it("joins the currency, people and expenses with dots", () => {
    expect(formatSwitcherMeta("JPY", 4, 23)).toBe(
      "JPY · 4 people · 23 expenses",
    );
  });

  it("is singular for one person and one expense", () => {
    expect(formatSwitcherMeta("EUR", 1, 1)).toBe("EUR · 1 person · 1 expense");
  });
});

describe("matchesTripSearch", () => {
  it("finds part of a name in any case", () => {
    expect(matchesTripSearch("Lisbon with the team", "LIS")).toBe(true);
    expect(matchesTripSearch("Lisbon with the team", "the team")).toBe(true);
    expect(matchesTripSearch("Lisbon", "kyoto")).toBe(false);
  });

  // NFD splits "à" into "a" plus a mark, but leaves "Đ" whole
  it("ignores Vietnamese accents and Đ on either side", () => {
    expect(matchesTripSearch("Đà Lạt", "da lat")).toBe(true);
    expect(matchesTripSearch("Đà Lạt", "ĐÀ LẠT")).toBe(true);
    expect(matchesTripSearch("Da Lat", "đà lạt")).toBe(true);
    expect(matchesTripSearch("Đà Nẵng", "da lat")).toBe(false);
  });

  // "Ł" is a stroke, not an accent, so NFD leaves it whole like "Đ"
  it("ignores Polish accents and Ł on either side", () => {
    expect(matchesTripSearch("Łódź", "lodz")).toBe(true);
    expect(matchesTripSearch("Lodz", "łódź")).toBe(true);
  });

  it("matches every trip when the query is empty or only spaces", () => {
    expect(matchesTripSearch("Lisbon", "")).toBe(true);
    expect(matchesTripSearch("Lisbon", "  ")).toBe(true);
  });

  it("ignores spaces around the query", () => {
    expect(matchesTripSearch("Lisbon with the team", "  lisbon ")).toBe(true);
  });
});
