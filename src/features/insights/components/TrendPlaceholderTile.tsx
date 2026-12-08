import { colors } from "@/themes/color";
import { Text, View } from "react-native";
import Svg, { Line, Rect } from "react-native-svg";

// NOTE - no token for the 80 × 64 drawing or its 2.5 stroke (board StateOneExpense)
const ART_WIDTH = 80;
const ART_HEIGHT = 64;
const STROKE = 2.5;
const DASH = "4 4";

// One day of spending has no trend yet: a base line, the one real bar drawn
// solid, and two dashed bars for the days still to come
function TrendLineArt() {
  const stroke = colors.ink[900];
  const base = ART_HEIGHT - STROKE / 2;

  return (
    <Svg width={ART_WIDTH} height={ART_HEIGHT}>
      <Line
        x1={0}
        y1={base}
        x2={ART_WIDTH}
        y2={base}
        stroke={stroke}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      <Rect x={8} y={20} width={16} height={base - 20} rx={3} fill={stroke} />
      <Rect
        x={32}
        y={34}
        width={16}
        height={base - 34}
        rx={3}
        fill="none"
        stroke={stroke}
        strokeWidth={STROKE}
        strokeDasharray={DASH}
      />
      <Rect
        x={56}
        y={8}
        width={16}
        height={base - 8}
        rx={3}
        fill="none"
        stroke={stroke}
        strokeWidth={STROKE}
        strokeDasharray={DASH}
      />
    </Svg>
  );
}

export default function TrendPlaceholderTile() {
  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <Text className="text-ink-500 text-micro">Each day</Text>
      <View className="flex-row items-center gap-space-4">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <TrendLineArt />
        </View>
        <Text className="flex-1 text-ink-700 text-label">
          The trend starts once a second day has spending.
        </Text>
      </View>
    </View>
  );
}
