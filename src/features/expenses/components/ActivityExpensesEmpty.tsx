import Raven from "@/components/Raven";
import { Text, View } from "react-native";

// InsightsEmpty's layout: text on the left, the peeking raven leaning in
// from the right edge
export default function ActivityExpensesEmpty(props: {
  heading: string;
  caption: string | null;
}) {
  const { heading, caption } = props;
  return (
    <View className="flex-row items-end gap-space-3">
      <View className="flex-1 gap-space-2">
        <Text className="text-ink-900 text-title">{heading}</Text>
        {caption && <Text className="text-ink-700 text-body">{caption}</Text>}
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
