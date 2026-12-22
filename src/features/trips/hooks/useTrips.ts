import { getTripsWithRelations } from "@/db/trips";
import { transformTripWithRelationsRow } from "@/domain/transforms";
import {
  getTripCardData,
  matchesTripSearch,
} from "@/features/trips/helpers/tripsHelpers";
import { TripCardData } from "@/types/TTrips";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { TextInput } from "react-native";

export function useTrips() {
  const [trips, setTrips] = useState<TripCardData[] | null>(null);

  const router = useRouter();

  const isFocused = useIsFocused();
  const [query, setQuery] = useState("");
  const searchRef = useRef<TextInput>(null);
  const listedTrips = trips?.filter((data) =>
    matchesTripSearch(data.trip.name, query),
  );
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
    listedTrips,
    hasNoTrips,
  };
}
