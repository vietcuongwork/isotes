import { ExpensePhoto } from "@/types/TExpensePhoto";
import PhotoFan from "@/features/expenseDetail/photos/components/PhotoFan";
import PhotosEmptyBlock from "@/features/expenseDetail/photos/components/PhotosEmptyBlock";
import PhotosHeader from "@/features/expenseDetail/photos/components/PhotosHeader";
import { View } from "react-native";

interface PhotosSectionProps {
  photos: ExpensePhoto[];
  pendingIds: string[];
  scale: number;
  onAdd: () => void;
  onOpen: (index: number) => void;
}

// The photos block under the position line: the empty block, or the header
// and the fan
export default function PhotosSection({
  photos,
  pendingIds,
  scale,
  onAdd,
  onOpen,
}: PhotosSectionProps) {
  if (photos.length === 0 && pendingIds.length === 0) {
    return (
      <View className="mt-space-6">
        <PhotosEmptyBlock onPress={onAdd} />
      </View>
    );
  }

  return (
    <View className="mt-space-6">
      <PhotosHeader count={photos.length + pendingIds.length} onAdd={onAdd} />
      <PhotoFan
        photos={photos}
        pendingIds={pendingIds}
        scale={scale}
        onOpen={onOpen}
      />
    </View>
  );
}
