import { getTripsWithRelations } from "@/db/trips";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import { filterTrips } from "@/features/trips/helpers/filterTrips";
import { getTripCardData } from "@/features/trips/helpers/tripsHelpers";
import { useTripFilterStore } from "@/stores/useTripFilterStore";
import { TripCardData, TripFilter, TripSort } from "@/types/TTrips";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { TextInput } from "react-native";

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

// null until the first fetch resolves, so the screen can tell "loading" from
// "no trips" and never flashes the empty state
export function useTrips() {
  const [trips, setTrips] = useState<TripCardData[] | null>(null);
  // Shared with the drawer
  const { filter, sort, setFilter, setSort } = useTripFilter();

  const router = useRouter();

  // StatusBar props merge in mount order and a pushed screen keeps this one
  // mounted, so dark text is rendered only while Trips is on top.
  const isFocused = useIsFocused();
  // Kept in this screen, which stays mounted under a pushed trip, so the
  // query survives the trip and back
  const [query, setQuery] = useState("");
  const searchRef = useRef<TextInput>(null);
  const view = trips
    ? filterTrips({ cards: trips, query, filter, sort })
    : undefined;
  // Still null while loading, so the empty state can't flash
  const hasNoTrips = trips?.length === 0;

  // A pushed screen keeps Trips mounted, so its search would stay focused
  // under it and still have the caret on Back
  useEffect(() => {
    if (!isFocused) searchRef.current?.blur();
  }, [isFocused]);
  // One-shot fetch on every focus, so a trip edited and left shows its new
  // totals (ADR 0009 allows one combined query here)
  useFocusEffect(
    useCallback(() => {
      getTripsWithRelations().then((rows) => {
        setTrips(
          rows.map((row) =>
            getTripCardData(transformTripWithRelationsRow(row)),
          ),
        );
      });
    }, []),
  );

  return {
    router,
    isFocused,
    query,
    setQuery,
    searchRef,
    view,
    hasNoTrips,
    filter,
    sort,
    setFilter,
    setSort,
  };
}
