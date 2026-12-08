import Raven from "@/components/Raven";
import { Text, View } from "react-native";

// Text on the left, the peeking raven leaning in from the right edge, as
// ExpenseEmpty lays it out (board StateEmpty)
export default function InsightsEmpty() {
  // NOTE - no token for 114, falling back to mt-[114px]: StateEmpty starts the text block at y 312, 138 below the subtitle, less the list's 24 gap
  return (
    <View className="mt-[114px] flex-row items-end gap-space-3">
      <View className="flex-1 gap-space-2">
        <Text className="text-ink-900 text-title">Nothing spent yet</Text>
        <Text className="text-ink-700 text-body">
          Add the first expense and this tab shows where the money goes, day by
          day and person by person.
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
