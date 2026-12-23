import { getTripsWithRelations } from "@/db/trips";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import { filterTrips } from "@/features/trips/helpers/filterTrips";
import { getTripCardData } from "@/features/trips/helpers/tripsHelpers";
import { useTripFilter } from "@/features/trips/hooks/useTripFilter";
import { TripCardData } from "@/types/TTrips";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { TextInput } from "react-native";

export function useTrips() {
  const [trips, setTrips] = useState<TripCardData[] | null>(null);
  const { filter, sort, setFilter, setSort } = useTripFilter();

  const router = useRouter();

  const isFocused = useIsFocused();
  const [query, setQuery] = useState("");
  const searchRef = useRef<TextInput>(null);
  const view = trips
    ? filterTrips({ cards: trips, query, filter, sort })
    : undefined;
  const hasNoTrips = trips?.length === 0;

  useEffect(() => {
    if (!isFocused) searchRef.current?.blur();
  }, [isFocused]);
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
