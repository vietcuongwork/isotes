import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { TripFilter } from "@/types/TTrips";
import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * VoiceOver reads the new count once the filter changes, from the list the
 * pick was made on. Trips and the drawer share the filter, so only the active
 * one announces; the other keeps up silently and says nothing when it comes back
 */
export function useFilterAnnouncement(
  filter: TripFilter,
  count: number | undefined,
  isActive: boolean,
): void {
  // Starts at the mounted filter, so opening the screen says nothing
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
