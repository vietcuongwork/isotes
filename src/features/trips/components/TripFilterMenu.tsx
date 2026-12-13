import {
  FILTER_LABELS,
  SORT_LABELS,
} from "@/features/trips/helpers/filterTrips";
import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { colors } from "@/themes/color";
import { TripFilter, TripSort } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface MenuAnchor {
  top: number;
  right: number;
}

interface TripFilterMenuProps {
  anchor: MenuAnchor;
  width: number;
  filter: TripFilter;
  sort: TripSort;
  /** Trips per filter; the drawer shows none */
  counts?: Record<TripFilter, number>;
  onPickFilter: (filter: TripFilter) => void;
  onPickSort: (sort: TripSort) => void;
  onClose: () => void;
}

interface MenuRowProps {
  label: string;
  count?: number;
  isChecked: boolean;
  onPress: () => void;
}

const FILTERS: TripFilter[] = ["all", "owe", "get", "square"];
const SORTS: TripSort[] = ["recent", "newest", "oldest"];

function MenuHeader(props: { title: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="px-space-3 text-ink-500 text-micro"
    >
      {props.title}
    </Text>
  );
}

function MenuRow(props: MenuRowProps) {
  const { label, count, isChecked, onPress } = props;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isChecked }}
      accessibilityLabel={
        count === undefined ? label : `${label}, ${formatTripCount(count)}`
      }
      onPress={onPress}
      // NOTE - no token for the 44pt touch target, falling back to min-h-[44px]
      className={cn(
        "min-h-[44px] flex-row items-center gap-space-2 rounded-md px-space-3",
        isChecked && "bg-shine-100",
      )}
    >
      <Text className="flex-1 text-ink-900 text-body">{label}</Text>
      {count !== undefined && (
        <Text className="tabular-nums text-ink-500 text-body">{count}</Text>
      )}
      {/* Holds the check's width on every row, so the counts line up */}
      <View className="w-space-4">
        {isChecked && <Check size={16} color={colors.shine[700]} />}
      </View>
    </Pressable>
  );
}

// Rendered without a wrapper, so the panel is a sibling of the host's content
// and accessibilityViewIsModal hides that content from VoiceOver
export default function TripFilterMenu(props: TripFilterMenuProps) {
  const { anchor, width, filter, sort, counts } = props;
  const { onPickFilter, onPickSort, onClose } = props;

  return (
    <>
      {/* Tap outside: closes with no change */}
      <Pressable
        accessible={false}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        testID="trip-filter-menu"
        accessibilityLabel="Filter and sort trips"
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        className="absolute gap-space-1 rounded-lg bg-card px-space-2 pb-space-2 pt-space-4 shadow-lifted"
        style={{ top: anchor.top, right: anchor.right, width }}
      >
        <MenuHeader title="Show" />
        {FILTERS.map((id) => (
          <MenuRow
            key={id}
            label={FILTER_LABELS[id]}
            count={counts?.[id]}
            isChecked={filter === id}
            onPress={() => onPickFilter(id)}
          />
        ))}
        {/* NOTE - no token for a hairline, falling back to h-[1px] */}
        <View className="mx-space-3 my-space-1 h-[1px] bg-ink-100" />
        <MenuHeader title="Sort by" />
        {SORTS.map((id) => (
          <MenuRow
            key={id}
            label={SORT_LABELS[id]}
            isChecked={sort === id}
            onPress={() => onPickSort(id)}
          />
        ))}
      </View>
    </>
  );
}
