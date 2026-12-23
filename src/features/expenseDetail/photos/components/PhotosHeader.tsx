import { getPhotoSlots } from "@/features/expenseDetail/photos/helpers/photoLayout";
import { colors } from "@/themes/color";
import { Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface PhotosHeaderProps {
  count: number;
  onAdd: () => void;
}

export default function PhotosHeader({ count, onAdd }: PhotosHeaderProps) {
  const slots = getPhotoSlots(count);

  return (
    <View className="min-h-[44px] flex-row items-center justify-between">
      <Text className="text-ink-500 text-micro">{slots.header}</Text>
      {slots.canAdd && (
        <Pressable
          onPress={onAdd}
          hitSlop={{ top: 4, bottom: 4 }}
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
          className="h-[36px] flex-row items-center gap-space-1 rounded-md bg-ink-100 px-space-3 active:opacity-70"
        >
          <Plus size={16} strokeWidth={2} color={colors.ink[900]} />
          <Text className="text-ink-900 text-label">Add</Text>
        </Pressable>
      )}
    </View>
  );
}
