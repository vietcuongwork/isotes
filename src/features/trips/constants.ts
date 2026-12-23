import { getPositionLabel, PositionState } from "@/domain/positionTone";
import { TripFilter, TripSort } from "@/types/TTrips";

export const FILTERS: TripFilter[] = ["all", "owe", "get", "square"];
export const SORTS: TripSort[] = ["recent", "newest", "oldest"];

export const FILTER_LABELS: Record<TripFilter, string> = {
  all: "All",
  owe: getPositionLabel("owe"),
  get: getPositionLabel("get"),
  square: getPositionLabel("square"),
};

export const SORT_LABELS: Record<TripSort, string> = {
  recent: "Recently viewed",
  newest: "Newest",
  oldest: "Oldest",
};

export const EMPTY_FILTER_TITLES: Record<PositionState, string> = {
  owe: "You don't owe on any trip",
  get: "No trip owes you",
  square: "No trip is all square yet",
};
