import { photoUri } from "@/domain/photoFiles";
import { colors } from "@/themes/color";
import { Image } from "expo-image";
import { ImageOff } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

type PhotoCardProps =
  | { kind: "photo"; fileName: string; label: string; onPress: () => void }
  | { kind: "saving"; label: string };

// One photo card: a white frame around the photo, a spinner while it saves, or
// "Photo missing" when its file can't be read (canvas 08 PhotosFan3)
export default function PhotoCard(props: PhotoCardProps) {
  const { label } = props;
  const [failed, setFailed] = useState(false);
  const isSaving = props.kind === "saving";

  return (
    // NOTE - no token for the 148x188 card or its 6pt frame, falling back to w-[148px] h-[188px] p-[6px] (the PhotosFan3 board's values)
    <Pressable
      onPress={props.kind === "photo" ? props.onPress : undefined}
      disabled={isSaving}
      accessibilityRole={isSaving ? undefined : "button"}
      accessibilityLabel={label}
      className="h-[188px] w-[148px] rounded-lg bg-card p-[6px] shadow-card"
    >
      {/* NOTE - no token for the 14pt inner radius, falling back to rounded-[14px] (the frame's radius less its 6pt border) */}
      <View className="flex-1 items-center justify-center overflow-hidden rounded-[14px] bg-ink-100">
        {props.kind === "saving" ? (
          <ActivityIndicator color={colors.ink[500]} />
        ) : failed ? (
          <View className="items-center gap-space-1">
            <ImageOff size={24} strokeWidth={1.75} color={colors.ink[500]} />
            <Text className="text-ink-500 text-caption">Photo missing</Text>
          </View>
        ) : (
          <Image
            source={{ uri: photoUri(props.fileName) }}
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
