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
  lastOpenedAt: null,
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

  it.each([
    ["all", "newest", ["empty", "get", "owe", "square"], 4],
    ["all", "oldest", ["empty", "square", "owe", "get"], 4],
    ["get", "newest", ["empty", "get"], 1],
    ["get", "oldest", ["empty", "get"], 1],
    ["owe", "newest", ["empty", "owe"], 1],
    ["owe", "oldest", ["empty", "owe"], 1],
    ["square", "newest", ["empty", "square"], 1],
    ["square", "oldest", ["empty", "square"], 1],
  ] as const)(
    "keeps the pinned trip first under %s, %s",
    (filter, sort, expected, matchCount) => {
      const result = view({ filter, sort, pinnedTripId: "empty" });
      expect(ids(result.trips)).toEqual(expected);
      expect(result.matchCount).toBe(matchCount);
    },
  );

  it("shows the pinned trip alone when only it matches", () => {
    const result = view({ filter: "owe", pinnedTripId: "owe" });
    expect(ids(result.trips)).toEqual(["owe"]);
    expect(result.matchCount).toBe(1);
  });

  it("counts no match when the pinned trip is the only one left", () => {
    const result = view({
      cards: [get, empty],
      filter: "owe",
      pinnedTripId: "get",
    });
    expect(ids(result.trips)).toEqual(["get"]);
    expect(result.matchCount).toBe(0);
  });

  // Opened trips sort by their visit; "square" was never opened
  const opened = [
    square,
    { ...get, lastOpenedAt: 15 },
    { ...empty, lastOpenedAt: 25 },
    { ...owe, lastOpenedAt: 90 },
  ];

  it("orders by last opened, placing a never-opened trip by created date", () => {
    expect(ids(view({ cards: opened, sort: "recent" }).trips)).toEqual([
      "owe",
      "empty",
      "square",
      "get",
    ]);
  });

  it("keeps the pinned trip first under recent", () => {
    const result = view({
      cards: opened,
      sort: "recent",
      pinnedTripId: "get",
    });
    expect(ids(result.trips)).toEqual(["get", "owe", "empty", "square"]);
  });

  it("orders trips opened in the same second by id", () => {
    const tied = [card("b", "B", 1, {}), card("a", "A", 1, {})];
    expect(ids(view({ cards: tied, sort: "recent" }).trips)).toEqual([
      "a",
      "b",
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
