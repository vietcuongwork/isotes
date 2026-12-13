import {
  getPositionLabel,
  POSITION_TONE,
  PositionState,
} from "@/domain/positionTone";
import { colors } from "@/themes/color";
import { motion } from "@/themes/motion";
import { TripFilter } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
  ReduceMotion,
} from "react-native-reanimated";

interface TripFilterChipProps {
  filter: TripFilter;
  onClear: () => void;
}

// The X takes the label's colour; POSITION_TONE has it as a class only
const ICON_COLORS: Record<PositionState, string> = {
  get: colors.get[600],
  owe: colors.owe[600],
  square: colors.shine[700],
};

// A fade stays under Reduce Motion
const fadeIn = FadeIn.duration(motion.fadeFast).reduceMotion(
  ReduceMotion.Never,
);

function Chip(props: TripFilterChipProps) {
  const { filter, onClear } = props;

  if (filter === "all") {
    return (
      // NOTE - no token for the 36pt chip height, falling back to h-[36px]
      <View className="h-[36px] justify-center rounded-md bg-ink-900 px-space-3">
        <Text className="text-card text-label">All trips</Text>
      </View>
    );
  }

  const label = getPositionLabel(filter);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Remove filter: ${label}`}
      onPress={onClear}
      // NOTE - no token for the 36pt chip height, falling back to h-[36px]
      className={cn(
        "h-[36px] flex-row items-center gap-space-1 rounded-md pl-space-3 pr-space-2",
        POSITION_TONE[filter].tint,
      )}
    >
      <Text className={cn("text-label", POSITION_TONE[filter].text)}>
        {label}
      </Text>
      <X size={16} color={ICON_COLORS[filter]} />
    </Pressable>
  );
}

// A chip for a new filter fades in; the one a screen mounts with is just there
export default function TripFilterChip(props: TripFilterChipProps) {
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View key={props.filter} entering={fadeIn}>
        <Chip {...props} />
      </Animated.View>
    </LayoutAnimationConfig>
  );
}
