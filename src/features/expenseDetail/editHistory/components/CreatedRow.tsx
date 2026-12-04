import { CreatedHistoryRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Plus } from "lucide-react-native";
import { Text, View } from "react-native";

// The expense as first saved. It never expands
export default function CreatedRow(props: { row: CreatedHistoryRow }) {
  const { row } = props;

  return (
    <View
      accessible
      accessibilityLabel={row.accessibilityLabel}
      className="flex-row items-center gap-space-3 rounded-md bg-ink-50 p-space-3"
    >
      {/* NOTE - no token for the 32pt circle, falling back to h-[32px] w-[32px] */}
      <View className="h-[32px] w-[32px] items-center justify-center rounded-pill bg-ink-100">
        <Plus size={16} strokeWidth={2} color={colors.ink[900]} />
      </View>
      <View className="min-w-0 flex-1">
        <View className="flex-row justify-between gap-space-2">
          <Text className="min-w-0 flex-1 text-ink-900 text-body">Created</Text>
          <Text style={tabularNums} className="text-ink-500 text-amount">
            {row.total}
          </Text>
        </View>
        <Text className="text-ink-500 text-caption">{row.time}</Text>
      </View>
    </View>
  );
}
