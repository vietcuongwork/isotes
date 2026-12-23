import { TripFilter, TripSort } from "@/types/TTrips";
import { create } from "zustand";

interface TripFilterState {
  filter: TripFilter;
  sort: TripSort;
  setFilter: (filter: TripFilter) => void;
  setSort: (sort: TripSort) => void;
}

export const initialState: Pick<TripFilterState, "filter" | "sort"> = {
  filter: "all",
  sort: "recent",
};

// No persist and no reset on unmount: the choice lasts while the app runs,
// shared by Trips and the drawer
export const useTripFilterStore = create<TripFilterState>((set) => ({
  ...initialState,
  setFilter: (filter) => set({ filter }),
  setSort: (sort) => set({ sort }),
}));
