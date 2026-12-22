import { getTripsWithRelations } from "@/db/trips";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import { getTripCardData } from "@/features/trips/helpers/tripsHelpers";
import { TripCardData } from "@/types/TTrips";
import { useEffect, useState } from "react";

function moveTripToTop(trips: TripCardData[], tripId: string): TripCardData[] {
  const current = trips.filter((data) => data.trip.id === tripId);
  const others = trips.filter((data) => data.trip.id !== tripId);
  return [...current, ...others];
}

export function useTripSwitcher(
  isOpen: boolean,
  currentTripId: string,
): TripCardData[] {
  const [trips, setTrips] = useState<TripCardData[]>([]);

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    getTripsWithRelations().then((rows) => {
      if (isCancelled) return;
      const cards = rows.map((row) =>
        getTripCardData(transformTripWithRelationsRow(row)),
      );
      setTrips(moveTripToTop(cards, currentTripId));
    });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, currentTripId]);

  return trips;
}
