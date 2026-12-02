import { colors } from "@/themes/color";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { Pressable, View } from "react-native";

interface PagerPillProps {
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
}

export default function PagerPill(props: PagerPillProps) {
  const { canUp, canDown, onUp, onDown } = props;

  return (
    // NOTE - no token for the 88 x 44 size beyond DESIGN.md's `pager`, falling back to w-[88px] h-[44px]
    <View className="h-[44px] w-[88px] flex-row items-center rounded-pill bg-ink-100">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous expense"
        accessibilityState={{ disabled: !canUp }}
        disabled={!canUp}
        onPress={onUp}
        className="h-full flex-1 items-center justify-center"
      >
        <ChevronUp
          size={24}
          strokeWidth={1.75}
          color={canUp ? colors.ink[900] : colors.ink[300]}
        />
      </Pressable>
      {/* NOTE - no token for the 20 px divider height, falling back to h-[20px] */}
      <View className="h-[20px] w-px bg-ink-200" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next expense"
        accessibilityState={{ disabled: !canDown }}
        disabled={!canDown}
        onPress={onDown}
        className="h-full flex-1 items-center justify-center"
      >
        <ChevronDown
          size={24}
          strokeWidth={1.75}
          color={canDown ? colors.ink[900] : colors.ink[300]}
        />
      </Pressable>
    </View>
  );
}
