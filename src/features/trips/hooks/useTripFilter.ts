import { useTripFilterStore } from "@/stores/useTripFilterStore";
import { TripFilter, TripSort } from "@/types/TTrips";
import * as Haptics from "expo-haptics";

// The filter and sort that Trips and the drawer share. A pick that changes the
// value gives one selection tick (DESIGN.md Haptics)
export function useTripFilter() {
  const filter = useTripFilterStore((state) => state.filter);
  const sort = useTripFilterStore((state) => state.sort);
  const storeFilter = useTripFilterStore((state) => state.setFilter);
  const storeSort = useTripFilterStore((state) => state.setSort);

  const setFilter = (next: TripFilter) => {
    if (next !== filter) void Haptics.selectionAsync();
    storeFilter(next);
  };
  const setSort = (next: TripSort) => {
    if (next !== sort) void Haptics.selectionAsync();
    storeSort(next);
  };

  return { filter, sort, setFilter, setSort };
}
