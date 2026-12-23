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
  /** For measureInWindow, so the menu can open below the icon */
  ref: Ref<View>;
  /** 48 matches the search field on Trips; 44 is the drawer's touch target */
  size: 44 | 48;
  filter: TripFilter;
  isOpen: boolean;
  onPress: () => void;
}

const SIZE_CLASSES: Record<TripFilterButtonProps["size"], string> = {
  // NOTE - no token for the 44pt touch target, falling back to h-[44px] w-[44px]
  44: "h-[44px] w-[44px]",
  48: "h-space-12 w-space-12",
};

// A fade stays under Reduce Motion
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
      {/* A new dot fades in; one the icon mounts with is just there */}
      <LayoutAnimationConfig skipEntering>
        {filter !== "all" && (
          // NOTE - no token for the 8pt dot and its 2pt ring: 12 box at 6/6 puts the dot 8 from the top and right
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
