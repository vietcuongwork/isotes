import SkeletonBone from "@/components/skeleton/SkeletonBone";
import TripFilterChip from "@/features/trips/components/TripFilterChip";
import { SORT_LABELS } from "@/features/trips/constants";
import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { TripFilter, TripSort } from "@/types/TTrips";
import { Text, View } from "react-native";

interface TripsCountRowProps {
  count: number | null;
  sort: TripSort;
  filter: TripFilter;
  onClearFilter: () => void;
}

export default function TripsCountRow(props: TripsCountRowProps) {
  const { count, sort, filter, onClearFilter } = props;

  return (
    <View className="min-h-[64px] flex-row items-center justify-between px-space-5 pb-space-2 pt-space-5">
      {count === null ? (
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
