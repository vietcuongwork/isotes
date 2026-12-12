import { colors } from "@/themes/color";
import { ChevronRight, History } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

// The entry to the Edit history sheet, shown once the expense has a saved edit
export default function EditHistoryTile(props: {
  subtitle: string;
  onPress?: () => void;
}) {
  const { subtitle, onPress } = props;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Edit history, ${subtitle}`}
      className="flex-row items-center gap-space-3 rounded-lg bg-card px-space-4 py-space-3 shadow-card active:bg-ink-100"
    >
      {/* NOTE - no token for the 40pt tile, falling back to h-[40px] w-[40px] */}
      <View className="h-[40px] w-[40px] items-center justify-center rounded-md bg-ink-100">
        <History size={20} strokeWidth={1.75} color={colors.ink[900]} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-ink-900 text-label">Edit history</Text>
        <Text className="text-ink-500 text-caption">{subtitle}</Text>
      </View>
      <ChevronRight size={20} strokeWidth={1.75} color={colors.ink[500]} />
    </Pressable>
  );
}
