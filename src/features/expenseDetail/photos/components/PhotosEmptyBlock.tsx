import { colors } from "@/themes/color";
import { Camera } from "lucide-react-native";
import { Pressable, Text } from "react-native";

interface PhotosEmptyBlockProps {
  onPress: () => void;
}

export default function PhotosEmptyBlock({ onPress }: PhotosEmptyBlockProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Add a photo"
      className="h-[120px] items-center justify-center gap-space-1 rounded-lg border-[1.5px] border-dashed border-ink-300 active:bg-ink-100"
    >
      <Camera size={24} strokeWidth={1.75} color={colors.ink[700]} />
      <Text className="text-ink-900 text-label">Add a photo</Text>
      <Text className="text-ink-500 text-caption">
        Receipts, the bill, the menu
      </Text>
    </Pressable>
  );
}
