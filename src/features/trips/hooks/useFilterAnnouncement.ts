import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { TripFilter } from "@/types/TTrips";
import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";

/** VoiceOver reads the new count once the filter changes */
export function useFilterAnnouncement(
  filter: TripFilter,
  count: number | undefined,
): void {
  // Starts at the mounted filter, so opening the screen says nothing
  const announcedFilter = useRef(filter);

  useEffect(() => {
    if (announcedFilter.current === filter || count === undefined) return;
    announcedFilter.current = filter;
    AccessibilityInfo.announceForAccessibility(formatTripCount(count));
  }, [filter, count]);
}
