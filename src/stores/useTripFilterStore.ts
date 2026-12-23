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

export const useTripFilterStore = create<TripFilterState>((set) => ({
  ...initialState,
  setFilter: (filter) => set({ filter }),
  setSort: (sort) => set({ sort }),
}));
