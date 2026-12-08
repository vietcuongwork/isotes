import Raven from "@/components/Raven";
import { Text, View } from "react-native";

// Copies ExpenseEmpty's layout: text on the left, the peeking raven leaning
// in from the right edge (board 39–45)
export default function NoExpensesState() {
  return (
    <View className="flex-row items-end gap-space-3">
      <View className="flex-1 gap-space-2">
        <Text className="text-ink-900 text-title">Nothing to settle yet</Text>
        <Text className="text-ink-700 text-body">
          Balances show up here once the trip has an expense.
        </Text>
      </View>
      {/* NOTE - no token for the board's 23pt bleed past the gutter, falling back to -mr-[23px] */}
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
