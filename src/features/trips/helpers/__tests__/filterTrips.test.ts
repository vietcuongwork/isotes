import { filterTrips } from "@/features/trips/helpers/filterTrips";
import { TripCardData } from "@/types/TTrips";

// tripsHelpers → expenseHelpers imports the draft store only for its dirty
// check; the real store pulls flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@/stores/useExpenseSheetStore", () => ({ draftInitialState: {} }));

const card = (
  id: string,
  name: string,
  createdAt: number,
  position: Partial<
    Pick<TripCardData, "expenseCount" | "paymentCount" | "balance">
  >,
): TripCardData => ({
  trip: {
    id,
    name,
    description: "",
    currency: {
      name: "Australian Dollar",
      code: "AUD",
      symbol: "$",
      decimalDigits: 2,
    },
    createdAt,
  },
  members: [],
  totalAmount: 0,
  expenseCount: 0,
  paymentCount: 0,
  balance: 0,
  ...position,
});

const get = card("get", "Kyoto get", 40, { expenseCount: 1, balance: 5 });
const owe = card("owe", "Kyoto owe", 30, { expenseCount: 1, balance: -5 });
// Float dust under half a cent reads as square
const square = card("square", "Osaka square", 20, {
  expenseCount: 2,
  balance: 0.0000001,
});
const empty = card("empty", "Osaka empty", 10, {});
const cards = [square, get, empty, owe];

const ids = (trips: TripCardData[]) => trips.map((data) => data.trip.id);
const view = (input: Partial<Parameters<typeof filterTrips>[0]> = {}) =>
  filterTrips({
    cards,
    query: "",
    filter: "all",
    sort: "newest",
    ...input,
  });

describe("filterTrips", () => {
  it.each([
    ["all", ["get", "owe", "square", "empty"]],
    ["get", ["get"]],
    ["owe", ["owe"]],
    ["square", ["square"]],
  ] as const)("shows the %s trips", (filter, expected) => {
    const result = view({ filter });
    expect(ids(result.trips)).toEqual(expected);
    expect(result.matchCount).toBe(expected.length);
  });

  it("counts a trip with nothing logged only under All", () => {
    expect(view().counts).toEqual({ all: 4, get: 1, owe: 1, square: 1 });
  });

  it("treats a trip with only payments as square", () => {
    const paid = card("paid", "Paid", 50, { paymentCount: 1 });
    expect(ids(view({ cards: [paid], filter: "square" }).trips)).toEqual([
      "paid",
    ]);
  });

  it("shows only trips matching both the search and the filter", () => {
    const result = view({ query: "osaka", filter: "square" });
    expect(ids(result.trips)).toEqual(["square"]);
    expect(result.matchCount).toBe(1);
    expect(view({ query: "osaka", filter: "owe" }).trips).toEqual([]);
  });

  it("counts each filter after the search", () => {
    expect(view({ query: "kyoto", filter: "owe" }).counts).toEqual({
      all: 2,
      get: 1,
      owe: 1,
      square: 0,
    });
  });

  it("orders by created date, newest or oldest first", () => {
    expect(ids(view({ sort: "newest" }).trips)).toEqual([
      "get",
      "owe",
      "square",
      "empty",
    ]);
    expect(ids(view({ sort: "oldest" }).trips)).toEqual([
      "empty",
      "square",
      "owe",
      "get",
    ]);
  });

  it("orders trips created in the same second by id", () => {
    const tied = [card("b", "B", 1, {}), card("a", "A", 1, {})];
    expect(ids(view({ cards: tied, sort: "newest" }).trips)).toEqual([
      "a",
      "b",
    ]);
    expect(ids(view({ cards: tied, sort: "oldest" }).trips)).toEqual([
      "a",
      "b",
    ]);
  });
});
