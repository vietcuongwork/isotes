import { photoUri } from "@/domain/photoFiles";
import { colors } from "@/themes/color";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import { cn } from "@/utils/cn";
import { Image } from "expo-image";
import { ImageOff, Trash2, X } from "lucide-react-native";
import { ReactNode, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

interface PhotoPreviewProps {
  visible: boolean;
  photos: ExpensePhoto[];
  startIndex: number;
  onClose: () => void;
  onRemove: (photo: ExpensePhoto) => void;
  children?: ReactNode;
}

export default function PhotoPreview({
  visible,
  photos,
  startIndex,
  onClose,
  onRemove,
  children,
}: PhotoPreviewProps) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(startIndex);
  const [seenStart, setSeenStart] = useState(startIndex);
  if (seenStart !== startIndex) {
    setSeenStart(startIndex);
    setIndex(startIndex);
  }
  const current = Math.min(index, Math.max(photos.length - 1, 0));
  const photo = photos[current];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      onShow={() => setIndex(startIndex)}
    >
      <View className="flex-1 gap-space-4 bg-ink-900 px-[20px] pb-[40px] pt-[56px]">
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close photos"
            className="h-[44px] w-[44px] items-center justify-center"
          >
            <X size={24} strokeWidth={1.75} color={colors.ink[200]} />
          </Pressable>
          <Text className="text-ink-200 text-label">
            {`Photo ${current + 1} of ${photos.length}`}
          </Text>
          <View className="h-[44px] w-[44px]" />
        </View>

        <View className="-mx-[20px] flex-1">
          <FlatList
            key={startIndex}
            data={photos}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={
              photos.length > 0
                ? Math.min(startIndex, photos.length - 1)
                : undefined
            }
            getItemLayout={(_, i) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            onMomentumScrollEnd={(e) =>
              setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
            }
            renderItem={({ item }) => (
              <PreviewPage fileName={item.fileName} width={width} />
            )}
          />
        </View>

        <View
          className="flex-row items-center justify-center gap-space-2"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {photos.map((p, i) => (
            <View
              key={p.id}
              className={cn(
                "h-[8px] w-[8px] rounded-pill",
                i === current ? "bg-card" : "bg-ink-500",
              )}
            />
          ))}
        </View>

        <Pressable
          onPress={() => photo && onRemove(photo)}
          accessibilityRole="button"
          accessibilityLabel="Remove photo"
          className="h-[52px] flex-row items-center justify-center gap-space-2 rounded-pill border-[1.5px] border-card active:opacity-70"
        >
          <Trash2 size={20} strokeWidth={1.75} color={colors.card} />
          <Text className="text-card text-body-lg-medium">Remove</Text>
        </Pressable>
      </View>
      {children}
    </Modal>
  );
}

function PreviewPage({ fileName, width }: { fileName: string; width: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={{ width }} className="px-[20px]">
      <View className="flex-1 items-center justify-center overflow-hidden rounded-card bg-ink-700">
        {failed ? (
          <View className="items-center gap-space-1">
            <ImageOff size={32} strokeWidth={1.75} color={colors.ink[200]} />
            <Text className="text-ink-200 text-caption">Photo missing</Text>
          </View>
        ) : (
          <Image
            source={{ uri: photoUri(fileName) }}
            contentFit="contain"
            cachePolicy="none"
            onError={() => setFailed(true)}
            style={{ width: "100%", height: "100%" }}
          />
        )}
      </View>
    </View>
  );
}
