import { ExpensePhoto } from "@/types/TExpensePhoto";
import PhotoCard from "@/features/expenseDetail/photos/components/PhotoCard";
import PhotosEmptyBlock from "@/features/expenseDetail/photos/components/PhotosEmptyBlock";
import { View } from "react-native";

interface PhotosSectionProps {
  photos: ExpensePhoto[];
  pendingIds: string[];
  onAdd: () => void;
  onOpen: (index: number) => void;
}

// The photos block under the position line: the empty block, or the cards.
// Phase 2 replaces the single card with a header and the fan
export default function PhotosSection({
  photos,
  pendingIds,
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

  const first = photos[0];
  return (
    <View className="mt-space-6 items-center">
      {first ? (
        <PhotoCard
          fileName={first.fileName}
          state="photo"
          label={`Photo 1 of ${photos.length}, opens it`}
          onPress={() => onOpen(0)}
        />
      ) : (
        <PhotoCard state="saving" label="Saving photo" />
      )}
    </View>
  );
}
