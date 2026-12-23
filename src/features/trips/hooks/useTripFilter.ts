import { useTripFilterStore } from "@/stores/useTripFilterStore";
import { TripFilter, TripSort } from "@/types/TTrips";
import * as Haptics from "expo-haptics";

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
