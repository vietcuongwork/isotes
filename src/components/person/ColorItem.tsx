import { colors } from "@/themes/color";
import { MemberColor } from "@/types/TExpense";
import { capitalize } from "@/utils/utils";
import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";

interface ColorItemProps {
  color: MemberColor;
  selected?: boolean;
  onPress: () => void;
}

export default function ColorItem({
  color,
  selected = false,
  onPress,
}: ColorItemProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={capitalize(color)}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="h-[52px] flex-1 items-center justify-center"
    >
      <View
        className="h-[40px] w-[40px] items-center justify-center rounded-pill"
        style={{ backgroundColor: colors.member[color] }}
      >
        {selected && (
          <>
            <View
              pointerEvents="none"
              className="absolute -inset-[2px] rounded-pill border-2 border-card"
            />
            <View
              pointerEvents="none"
              className="absolute -inset-[4px] rounded-pill border-2 border-ink-900"
            />
            <Check
              size={20}
              strokeWidth={2.25}
              color={colors.memberInk[color]}
            />
          </>
        )}
      </View>
    </Pressable>
  );
}
