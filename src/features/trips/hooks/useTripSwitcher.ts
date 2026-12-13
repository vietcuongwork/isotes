import { getTripsWithRelations } from "@/db/trips";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import { filterTrips } from "@/features/trips/helpers/filterTrips";
import { getTripCardData } from "@/features/trips/helpers/tripsHelpers";
import { useTripFilterStore } from "@/stores/useTripFilterStore";
import { TripCardData } from "@/types/TTrips";
import { useEffect, useState } from "react";

// Refetched each time the drawer opens; the last list shows until the query
// resolves (ADR 0009 allows one combined query here)
export function useTripSwitcher(isOpen: boolean, currentTripId: string) {
  // null until the first fetch resolves, so the empty line can't flash
  const [cards, setCards] = useState<TripCardData[] | null>(null);
  // Shared with Trips
  const filter = useTripFilterStore((state) => state.filter);
  const sort = useTripFilterStore((state) => state.sort);
  const setFilter = useTripFilterStore((state) => state.setFilter);
  const setSort = useTripFilterStore((state) => state.setSort);

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    getTripsWithRelations().then((rows) => {
      if (isCancelled) return;
      setCards(
        rows.map((row) => getTripCardData(transformTripWithRelationsRow(row))),
      );
    });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, currentTripId]);

  // The drawer has no search; the current trip stays first whatever the filter
  const view = cards
    ? filterTrips({
        cards,
        query: "",
        filter,
        sort,
        pinnedTripId: currentTripId,
      })
    : undefined;

  return { view, filter, sort, setFilter, setSort };
}
