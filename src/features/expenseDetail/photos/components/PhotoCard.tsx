import { photoUri } from "@/domain/photoFiles";
import { colors } from "@/themes/color";
import { Image } from "expo-image";
import { ImageOff } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

interface PhotoCardProps {
  fileName?: string;
  state: "photo" | "saving";
  label: string;
  onPress?: () => void;
}

// One photo card: a white frame around the photo, a spinner while it saves, or
// "Photo missing" when its file can't be read (canvas 08 PhotosFan3)
export default function PhotoCard({
  fileName,
  state,
  label,
  onPress,
}: PhotoCardProps) {
  const [failed, setFailed] = useState(false);
  const isSaving = state === "saving";

  return (
    // NOTE - no token for the 148x188 card, its 6pt frame or the 14pt inner radius, falling back to w-[148px] h-[188px] p-[6px] rounded-[14px] (the PhotosFan3 board's values)
    <Pressable
      onPress={onPress}
      disabled={isSaving || !onPress}
      accessibilityRole={isSaving ? undefined : "button"}
      accessibilityLabel={label}
      className="h-[188px] w-[148px] rounded-lg bg-card p-[6px] shadow-card"
    >
      {/* NOTE - no token for the 14pt inner radius, falling back to rounded-[14px] (the frame's radius less its 6pt border) */}
      <View className="flex-1 items-center justify-center overflow-hidden rounded-[14px] bg-ink-100">
        {isSaving ? (
          <ActivityIndicator color={colors.ink[500]} />
        ) : failed || !fileName ? (
          <View className="items-center gap-space-1">
            <ImageOff size={24} strokeWidth={1.75} color={colors.ink[500]} />
            <Text className="text-ink-500 text-caption">Photo missing</Text>
          </View>
        ) : (
          <Image
            source={{ uri: photoUri(fileName) }}
            contentFit="cover"
            // A file on the phone needs no cache, and a cached copy would hide a deleted file
            cachePolicy="none"
            onError={() => setFailed(true)}
            style={{ width: "100%", height: "100%" }}
          />
        )}
      </View>
    </Pressable>
  );
}
