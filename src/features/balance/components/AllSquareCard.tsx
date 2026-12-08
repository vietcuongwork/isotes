import Raven from "@/components/Raven";
import { Text, View } from "react-native";

// Shown in place of the settle-up card; no haptic, no animation (board 87–98)
export default function AllSquareCard() {
  return (
    <View className="items-center gap-space-2 rounded-lg bg-shine-100 p-space-6 shadow-card">
      <Raven pose="happy" height={96} />
      <Text className="text-ink-900 text-heading">All square</Text>
      <Text className="text-ink-700 text-caption">Nothing left to settle.</Text>
    </View>
  );
}
