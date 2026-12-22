import Raven from "@/components/Raven";
import { Text, View } from "react-native";

export default function NoExpensesState() {
  return (
    <View className="flex-row items-end gap-space-3">
      <View className="flex-1 gap-space-2">
        <Text className="text-ink-900 text-title">Nothing to settle yet</Text>
        <Text className="text-ink-700 text-body">
          Balances show up here once the trip has an expense.
        </Text>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="-mr-[23px]"
      >
        <Raven pose="peeking" height={96} />
      </View>
    </View>
  );
}
