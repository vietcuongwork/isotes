import SkeletonBone from "@/components/skeleton/SkeletonBone";
import { colors } from "@/themes/color";
import { Share } from "lucide-react-native";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

interface InsightsHeaderProps {
  /** null while the first read is out: drawn as a bar, under a SkeletonProvider */
  subtitle: string | null;
  share: { onPress: () => void; building: boolean } | null;
}

export default function InsightsHeader(props: InsightsHeaderProps) {
  const { subtitle, share } = props;

  return (
    <View className="flex-row items-start gap-space-3">
      <View className="flex-1 gap-space-1">
        <Text accessibilityRole="header" className="text-ink-900 text-display">
          Where it <Text className="text-ink-400">went</Text>
        </Text>
        {subtitle === null ? (
          // NOTE - no token for the caption's 20 line height or the 216 × 12 bar (board StateLoading), falling back to h-[20px], w-[216px] h-[12px]
          <View className="h-[20px] justify-center">
            <SkeletonBone className="h-[12px] w-[216px]" />
          </View>
        ) : (
          <Text className="text-ink-500 text-caption">{subtitle}</Text>
        )}
      </View>
      {share && (
        // NOTE - no token for the 44pt touch target, falling back to h-[44px] w-[44px]
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share insights as an image"
          accessibilityState={{ busy: share.building }}
          disabled={share.building}
          onPress={share.onPress}
          className="h-[44px] w-[44px] items-center justify-center rounded-pill bg-ink-100"
        >
          {share.building ? (
            <ActivityIndicator size="small" color={colors.ink[900]} />
          ) : (
            <Share size={20} strokeWidth={1.75} color={colors.ink[900]} />
          )}
        </Pressable>
      )}
    </View>
  );
}
