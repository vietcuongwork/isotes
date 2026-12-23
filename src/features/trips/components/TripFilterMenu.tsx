import {
  FILTER_LABELS,
  FILTERS,
  SORT_LABELS,
  SORTS,
} from "@/features/trips/constants";
import { formatTripCount } from "@/features/trips/helpers/tripsHelpers";
import { colors } from "@/themes/color";
import { motion } from "@/themes/motion";
import { TripFilter, TripSort } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  ReduceMotion,
  useReducedMotion,
  withSpring,
  withTiming,
} from "react-native-reanimated";

export interface MenuAnchor {
  top: number;
  right: number;
}

interface TripFilterMenuProps {
  anchor: MenuAnchor;
  width: number;
  filter: TripFilter;
  sort: TripSort;
  counts?: Record<TripFilter, number>;
  onPickFilter: (filter: TripFilter) => void;
  onPickSort: (sort: TripSort) => void;
  onClose: () => void;
}

interface MenuRowProps {
  label: string;
  count?: number;
  isChecked: boolean;
  index: number;
  onPress: () => void;
}

const ROW_STAGGER_MS = 30;

const fadeIn = FadeIn.duration(motion.fadeFast).reduceMotion(
  ReduceMotion.Never,
);
const fadeOut = FadeOut.duration(motion.fadeFast).reduceMotion(
  ReduceMotion.Never,
);

function springFromIcon() {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ scale: 0.4 }] },
    animations: {
      opacity: withTiming(1, { duration: motion.fadeFast }),
      transform: [{ scale: withSpring(1, motion.spring) }],
    },
  };
}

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
  const { label, count, isChecked, index, onPress } = props;
  const reduceMotion = useReducedMotion();

  const entering = reduceMotion
    ? undefined
    : FadeIn.duration(motion.fadeFast).delay(ROW_STAGGER_MS * index);

  return (
    <Animated.View entering={entering}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: isChecked }}
        accessibilityLabel={
          count === undefined ? label : `${label}, ${formatTripCount(count)}`
        }
        onPress={onPress}
        className={cn(
          "min-h-[44px] flex-row items-center gap-space-2 rounded-md px-space-3",
          isChecked && "bg-shine-100",
        )}
      >
        <Text className="flex-1 text-ink-900 text-body">{label}</Text>
        {count !== undefined && (
          <Text className="tabular-nums text-ink-500 text-body">{count}</Text>
        )}
        <View className="w-space-4">
          {isChecked && <Check size={16} color={colors.shine[700]} />}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function TripFilterMenu(props: TripFilterMenuProps) {
  const { anchor, width, filter, sort, counts } = props;
  const { onPickFilter, onPickSort, onClose } = props;
  const reduceMotion = useReducedMotion();

  return (
    <>
      <Pressable
        accessible={false}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        entering={reduceMotion ? fadeIn : springFromIcon}
        exiting={fadeOut}
        testID="trip-filter-menu"
        accessibilityLabel="Filter and sort trips"
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        className="absolute gap-space-1 rounded-lg bg-card px-space-2 pb-space-2 pt-space-4 shadow-lifted"
        style={{
          top: anchor.top,
          right: anchor.right,
          width,
          transformOrigin: "top right",
        }}
      >
        <MenuHeader title="Show" />
        {FILTERS.map((id, index) => (
          <MenuRow
            key={id}
            index={index}
            label={FILTER_LABELS[id]}
            count={counts?.[id]}
            isChecked={filter === id}
            onPress={() => onPickFilter(id)}
          />
        ))}
        <View className="mx-space-3 my-space-1 h-[1px] bg-ink-100" />
        <MenuHeader title="Sort by" />
        {SORTS.map((id, index) => (
          <MenuRow
            key={id}
            index={FILTERS.length + index}
            label={SORT_LABELS[id]}
            isChecked={sort === id}
            onPress={() => onPickSort(id)}
          />
        ))}
      </Animated.View>
    </>
  );
}
