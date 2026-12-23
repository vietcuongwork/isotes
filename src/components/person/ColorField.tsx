import { MEMBER_COLORS } from "@/domain/addPersonHelpers";
import { MemberColor } from "@/types/TExpense";
import { capitalize } from "@/utils/utils";
import { Text, View } from "react-native";
import ColorItem from "./ColorItem";

const SWATCHES_PER_ROW = 6;
const COLOR_ROWS = Array.from(
  { length: Math.ceil(MEMBER_COLORS.length / SWATCHES_PER_ROW) },
  (_, i) =>
    MEMBER_COLORS.slice(i * SWATCHES_PER_ROW, (i + 1) * SWATCHES_PER_ROW),
);

interface ColorFieldProps {
  selectedColor: MemberColor;
  onSelectColor: (color: MemberColor) => void;
}

export default function ColorField(props: ColorFieldProps) {
  const { selectedColor, onSelectColor } = props;

  return (
    <View className="gap-space-1">
      <View className="min-h-[20px] flex-row items-center justify-between">
        <Text className="text-ink-500 text-micro">Color</Text>
        <Text className="text-ink-500 text-caption">
          {capitalize(selectedColor)}
        </Text>
      </View>

      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Color"
        className="gap-space-1"
      >
        {COLOR_ROWS.map((row) => (
          <View key={row[0]} className="flex-row">
            {row.map((color) => (
              <ColorItem
                key={color}
                color={color}
                selected={color === selectedColor}
                onPress={() => onSelectColor(color)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
