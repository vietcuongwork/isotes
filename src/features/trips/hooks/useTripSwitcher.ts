import { getTripsWithRelations } from "@/db/trips";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import { filterTrips } from "@/features/trips/helpers/filterTrips";
import { getTripCardData } from "@/features/trips/helpers/tripsHelpers";
import { useTripFilter } from "@/features/trips/hooks/useTripFilter";
import { TripCardData } from "@/types/TTrips";
import { useEffect, useState } from "react";

export function useTripSwitcher(isOpen: boolean, currentTripId: string) {
  const [cards, setCards] = useState<TripCardData[] | null>(null);
  const { filter, sort, setFilter, setSort } = useTripFilter();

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
