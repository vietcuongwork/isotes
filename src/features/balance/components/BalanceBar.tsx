import { BAR_HALF_WIDTH } from "@/features/balance/helpers/getBalanceView";
import { cn } from "@/utils/cn";
import { View } from "react-native";

interface BalanceBarProps {
  tone: "get" | "owe" | "square";
  width: number;
}

// A 64-wide track with a center line: get grows right of it, owe grows left.
// The row's label already says the amount, so VoiceOver skips the bar.
export default function BalanceBar(props: BalanceBarProps) {
  const { tone, width } = props;
  // get starts at the center line, owe ends at it
  const left = tone === "get" ? BAR_HALF_WIDTH : BAR_HALF_WIDTH - width;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="relative h-space-4 w-space-16"
    >
      <View className="absolute left-space-8 top-0 h-space-4 w-px bg-ink-200" />
      {width > 0 && (
        <View
          className={cn(
            "absolute top-space-1 h-space-2 rounded-pill",
            tone === "get" ? "bg-get-600" : "bg-owe-600",
          )}
          // NOTE - no token: left and width are computed from the net
          style={{ width, left }}
        />
      )}
    </View>
  );
}
