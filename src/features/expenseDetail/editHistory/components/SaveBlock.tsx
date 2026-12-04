import { SaveRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { ChevronDown, Pencil } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

export default function SaveBlock(props: { row: SaveRow }) {
  const { row } = props;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.accessibilityLabel}
      accessibilityState={{ expanded: false }}
      className="flex-row items-center gap-space-3 rounded-md bg-ink-50 p-space-3"
    >
      {/* NOTE - no token for the 32pt circle, falling back to h-[32px] w-[32px] */}
      <View className="h-[32px] w-[32px] items-center justify-center rounded-pill bg-ink-100">
        <Pencil size={16} strokeWidth={2} color={colors.ink[900]} />
      </View>
      <View className="min-w-0 flex-1">
        <View className="flex-row justify-between gap-space-2">
          <Text
            className={cn(
              "min-w-0 flex-1 text-body",
              row.quiet ? "text-ink-500" : "text-ink-900",
            )}
          >
            {row.summary}
          </Text>
          <Text
            style={tabularNums}
            className={cn(
              "text-amount",
              row.totalChanged ? "text-ink-900" : "text-ink-500",
            )}
          >
            {row.total}
          </Text>
        </View>
        <Text className="text-ink-500 text-caption">{row.time}</Text>
      </View>
      <ChevronDown size={20} strokeWidth={1.75} color={colors.ink[500]} />
    </Pressable>
  );
}
