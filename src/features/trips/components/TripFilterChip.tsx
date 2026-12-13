import {
  getPositionLabel,
  POSITION_TONE,
  PositionState,
} from "@/domain/positionTone";
import { colors } from "@/themes/color";
import { TripFilter } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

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

export default function TripFilterChip(props: TripFilterChipProps) {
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
