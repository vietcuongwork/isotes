import { getPositionLabel, PositionState } from "@/domain/positionTone";
import { getTripCardState } from "@/domain/tripBalance";
import { matchesTripSearch } from "@/features/trips/helpers/tripsHelpers";
import { TripCardData, TripFilter, TripSort } from "@/types/TTrips";

interface FilterTripsInput {
  cards: TripCardData[];
  query: string;
  filter: TripFilter;
  sort: TripSort;
  /** Listed first whatever it matches: the drawer's current trip */
  pinnedTripId?: string;
}

export interface TripListView {
  trips: TripCardData[];
  matchCount: number;
  /** Trips per filter, after the search */
  counts: Record<TripFilter, number>;
}

export const FILTER_LABELS: Record<TripFilter, string> = {
  all: "All",
  owe: getPositionLabel("owe"),
  get: getPositionLabel("get"),
  square: getPositionLabel("square"),
};

// A filter that nothing matches, on Trips and in the drawer
export const EMPTY_FILTER_TITLES: Record<PositionState, string> = {
  owe: "You don't owe on any trip",
  get: "No trip owes you",
  square: "No trip is all square yet",
};

export const SORT_LABELS: Record<TripSort, string> = {
  recent: "Recently viewed",
  newest: "Newest",
  oldest: "Oldest",
};

// A trip never opened sorts by when it was created
const viewedAt = (card: TripCardData) =>
  card.lastOpenedAt ?? card.trip.createdAt;

// Each ties by id, so the order is stable
const COMPARE_TRIPS: Record<
  TripSort,
  (a: TripCardData, b: TripCardData) => number
> = {
  recent: (a, b) =>
    viewedAt(b) - viewedAt(a) || a.trip.id.localeCompare(b.trip.id),
  newest: (a, b) =>
    b.trip.createdAt - a.trip.createdAt || a.trip.id.localeCompare(b.trip.id),
  oldest: (a, b) =>
    a.trip.createdAt - b.trip.createdAt || a.trip.id.localeCompare(b.trip.id),
};

function getCardState(card: TripCardData) {
  return getTripCardState({
    expenseCount: card.expenseCount,
    paymentCount: card.paymentCount,
    balance: card.balance,
    decimalDigits: card.trip.currency.decimalDigits,
  });
}

// A trip with nothing logged counts under `all` only
function countByFilter(cards: TripCardData[]): Record<TripFilter, number> {
  const counts = { all: cards.length, get: 0, owe: 0, square: 0 };
  for (const card of cards) {
    const state = getCardState(card);
    if (state !== "empty") counts[state] += 1;
  }
  return counts;
}

export function filterTrips(input: FilterTripsInput): TripListView {
  const { cards, query, filter, sort, pinnedTripId } = input;
  const searched = cards.filter((card) =>
    matchesTripSearch(card.trip.name, query),
  );
  const shown =
    filter === "all"
      ? searched
      : searched.filter((card) => getCardState(card) === filter);

  const sorted = [...shown].sort(COMPARE_TRIPS[sort]);
  const pinned = cards.find((card) => card.trip.id === pinnedTripId);

  return {
    trips: pinned
      ? [pinned, ...sorted.filter((card) => card !== pinned)]
      : sorted,
    matchCount: shown.length,
    counts: countByFilter(searched),
  };
}
