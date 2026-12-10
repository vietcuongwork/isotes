import { colors } from "@/themes/color";
import { Check } from "lucide-react-native";
import { Text, View } from "react-native";

interface SquareBadgeProps {
  text: string;
  sub: string | null;
}

// "Square on Oct 10", with "Owing again since Oct 12" beside it when it applies
export default function SquareBadge(props: SquareBadgeProps) {
  const { text, sub } = props;

  return (
    <View className="flex-row flex-wrap items-center gap-space-2">
      {/* //NOTE - no token for the board's 28pt badge height, falling back to h-[28px] */}
      <View className="h-[28px] flex-row items-center gap-space-1 rounded-pill bg-shine-100 px-space-3">
        <Check size={16} color={colors.shine[700]} />
        <Text className="text-shine-700 text-label">{text}</Text>
      </View>
      {sub && <Text className="text-ink-500 text-caption">{sub}</Text>}
    </View>
  );
}
