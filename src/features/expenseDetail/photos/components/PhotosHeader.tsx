import { getPhotoSlots } from "@/features/expenseDetail/photos/helpers/photoLayout";
import { colors } from "@/themes/color";
import { Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface PhotosHeaderProps {
  count: number;
  onAdd: () => void;
}

// "PHOTOS · n OF 3" and the "+ Add" chip, which hides when all slots are full
// (canvas 08 PhotosFan3, PhotosFan2)
export default function PhotosHeader({ count, onAdd }: PhotosHeaderProps) {
  const slots = getPhotoSlots(count);

  return (
    // NOTE - no token for the 44pt header height (a touch target): min-h-[44px]
    <View className="min-h-[44px] flex-row items-center justify-between">
      <Text className="text-ink-500 text-micro">{slots.header}</Text>
      {slots.canAdd && (
        // The chip is 36 tall; 4 above and below reach a 44 target
        <Pressable
          onPress={onAdd}
          hitSlop={{ top: 4, bottom: 4 }}
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
          // NOTE - no token for the 36pt chip height or its radius 12: h-[36px] rounded-[12px] (the board's values)
          className="h-[36px] flex-row items-center gap-space-1 rounded-[12px] bg-ink-100 px-space-3 active:opacity-70"
        >
          <Plus size={16} strokeWidth={2} color={colors.ink[900]} />
          <Text className="text-ink-900 text-label">Add</Text>
        </Pressable>
      )}
    </View>
  );
}
