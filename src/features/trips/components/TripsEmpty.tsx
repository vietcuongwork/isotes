import Raven from "@/components/Raven";
import { Text, View } from "react-native";

export default function TripsEmpty() {
  return (
    <View className="flex-1 items-center justify-center gap-space-4 px-space-5 pb-[136px] pt-space-6">
      <Raven pose="sleeping" height={134} />
      <Text accessibilityRole="header" className="text-ink-900 text-title">
        No trips yet
      </Text>
      <Text className="max-w-[280px] text-center text-ink-700 text-body">
        Start a trip, add who&apos;s coming, and log what you spend as you go.
      </Text>
    </View>
  );
}
