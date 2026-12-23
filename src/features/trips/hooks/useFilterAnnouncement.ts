import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { TripFilter } from "@/types/TTrips";
import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";

export function useFilterAnnouncement(
  filter: TripFilter,
  count: number | undefined,
  isActive: boolean,
): void {
  const announcedFilter = useRef(filter);

  useEffect(() => {
    if (!isActive) {
      announcedFilter.current = filter;
      return;
    }
    if (announcedFilter.current === filter || count === undefined) return;
    announcedFilter.current = filter;
    AccessibilityInfo.announceForAccessibility(formatTripCount(count));
  }, [filter, count, isActive]);
}
