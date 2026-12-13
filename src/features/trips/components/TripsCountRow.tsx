import SkeletonBone from "@/components/skeleton/SkeletonBone";
import TripFilterChip from "@/features/trips/components/TripFilterChip";
import { SORT_LABELS } from "@/features/trips/helpers/filterTrips";
import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { TripFilter, TripSort } from "@/types/TTrips";
import { Text, View } from "react-native";

interface TripsCountRowProps {
  /** null while the first read is pending: a bone replaces the count */
  count: number | null;
  sort: TripSort;
  filter: TripFilter;
  onClearFilter: () => void;
}

// Pinned above the list: only the cards scroll
export default function TripsCountRow(props: TripsCountRowProps) {
  const { count, sort, filter, onClearFilter } = props;

  return (
    // NOTE - no token for 64 (20 top + 36 chip + 8 bottom), falling back to min-h-[64px]
    <View className="min-h-[64px] flex-row items-center justify-between px-space-5 pb-space-2 pt-space-5">
      {count === null ? (
        // NOTE - no token for the 48 x 10 count bar; its 3 margins fill the micro text's 16 line (10 + 3 + 3), falling back to arbitrary values
        <SkeletonBone className="my-[3px] h-[10px] w-[48px]" />
      ) : (
        <Text className="text-ink-500 text-micro">
          {formatTripCount(count)} · {SORT_LABELS[sort]}
        </Text>
      )}
      <TripFilterChip filter={filter} onClear={onClearFilter} />
    </View>
  );
}
