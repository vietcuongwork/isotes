import { POSITION_TONE } from "@/domain/positionTone";
import { colors } from "@/themes/color";
import { motion } from "@/themes/motion";
import { TripFilter } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { SlidersHorizontal } from "lucide-react-native";
import { Ref } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
  ReduceMotion,
} from "react-native-reanimated";

interface TripFilterButtonProps {
  ref: Ref<View>;
  size: 44 | 48;
  filter: TripFilter;
  isOpen: boolean;
  onPress: () => void;
}

const SIZE_CLASSES: Record<TripFilterButtonProps["size"], string> = {
  44: "h-[44px] w-[44px]",
  48: "h-space-12 w-space-12",
};

const fadeIn = FadeIn.duration(motion.fadeFast).reduceMotion(
  ReduceMotion.Never,
);

export default function TripFilterButton(props: TripFilterButtonProps) {
  const { ref, size, filter, isOpen, onPress } = props;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel="Filter and sort trips"
      accessibilityState={{ expanded: isOpen }}
      onPress={onPress}
      className={cn(
        "items-center justify-center rounded-pill bg-ink-100",
        SIZE_CLASSES[size],
      )}
    >
      <SlidersHorizontal size={20} color={colors.ink[900]} />
      <LayoutAnimationConfig skipEntering>
        {filter !== "all" && (
          <Animated.View
            key={filter}
            entering={fadeIn}
            className="absolute right-[6px] top-[6px] h-[12px] w-[12px] rounded-pill border-2 border-ink-100"
            style={{ backgroundColor: POSITION_TONE[filter].dot }}
          />
        )}
      </LayoutAnimationConfig>
    </Pressable>
  );
}
