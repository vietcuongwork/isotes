import Avatar from "@/components/Avatar";
import BalanceBar from "@/features/balance/components/BalanceBar";
import { PersonBalanceRow as Row } from "@/features/balance/helpers/getBalanceView";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { ChevronDown } from "lucide-react-native";
import { Text, View } from "react-native";

interface PersonBalanceRowProps {
  row: Row;
  isFirst: boolean;
}

// Copied from PersonRow, not imported: features don't import each other (ADR 0018)
const TONE_TEXT: Record<Row["tone"], string> = {
  get: "text-get-600",
  owe: "text-owe-600",
  square: "text-ink-500",
};

export default function PersonBalanceRow(props: PersonBalanceRowProps) {
  const { row, isFirst } = props;
  const { member } = row;

  return (
    <View
      accessible
      accessibilityLabel={`${row.label}, collapsed`}
      accessibilityState={{ expanded: false }}
      className={cn(
        "flex-row items-center gap-space-3 py-space-3",
        !isFirst && "border-t border-ink-100",
      )}
    >
      <Avatar
        label={getInitial(member.name)}
        color={member.memberColor}
        ringClassName="p-0"
        innerViewClassName="h-space-8 w-space-8"
        textClassName="text-initial-md"
      />
      <Text className="min-w-0 flex-1 text-ink-900 text-body" numberOfLines={1}>
        {member.name}
      </Text>
      <BalanceBar tone={row.tone} width={row.barWidth} />

      {/* Amount and word */}
      {/* //NOTE - no token for the board's 76 amount column, falling back to min-w-[76px] */}
      <View className="min-w-[76px] items-end">
        <Text
          className={cn("text-amount", TONE_TEXT[row.tone])}
          style={tabularNums}
        >
          {row.amount}
        </Text>
        <Text className="text-ink-500 text-caption">{row.word}</Text>
      </View>
      <ChevronDown size={20} color={colors.ink[500]} />
    </View>
  );
}
