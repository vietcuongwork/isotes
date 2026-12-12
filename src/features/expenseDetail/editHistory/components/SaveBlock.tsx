import ActivityChangeRow from "@/features/expenseDetail/editHistory/components/ActivityChangeRow";
import AmountChangeRow from "@/features/expenseDetail/editHistory/components/AmountChangeRow";
import DateChangeRow from "@/features/expenseDetail/editHistory/components/DateChangeRow";
import DescriptionChangeRow from "@/features/expenseDetail/editHistory/components/DescriptionChangeRow";
import PayerChangeRow from "@/features/expenseDetail/editHistory/components/PayerChangeRow";
import PeopleChangeRow from "@/features/expenseDetail/editHistory/components/PeopleChangeRow";
import ShareTable from "@/features/expenseDetail/editHistory/components/ShareTable";
import SplitChangeRow from "@/features/expenseDetail/editHistory/components/SplitChangeRow";
import PositionLine, {
  PositionTone,
} from "@/features/expenseDetail/components/PositionLine";
import {
  ChangeRow,
  SaveRow,
  ShareLine,
} from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { colors } from "@/themes/color";
import { fontFamily, tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  CircleMinus,
  LucideIcon,
  Pencil,
} from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface SaveBlockProps {
  row: SaveRow;
  isOpen: boolean;
  onToggle: () => void;
}

// A lower share is good for you (green, down); a higher one is not (red, up)
const SHARE_LINES: Record<
  ShareLine["kind"],
  { tone: PositionTone; Icon: LucideIcon; hintText: string }
> = {
  fell: { tone: "get", Icon: ArrowDownLeft, hintText: "text-get-600" },
  rose: { tone: "owe", Icon: ArrowUpRight, hintText: "text-owe-600" },
  out: { tone: "neutral", Icon: CircleMinus, hintText: "text-ink-500" },
};

function renderChange(change: ChangeRow, isFirst: boolean) {
  const key = change.kind;
  switch (change.kind) {
    case "amount":
      return <AmountChangeRow key={key} row={change} isFirst={isFirst} />;
    case "description":
      return <DescriptionChangeRow key={key} row={change} isFirst={isFirst} />;
    case "activity":
      return <ActivityChangeRow key={key} row={change} isFirst={isFirst} />;
    case "date":
      return <DateChangeRow key={key} row={change} isFirst={isFirst} />;
    case "paidBy":
      return <PayerChangeRow key={key} row={change} isFirst={isFirst} />;
    case "people":
      return <PeopleChangeRow key={key} row={change} isFirst={isFirst} />;
    case "split":
      return <SplitChangeRow key={key} row={change} isFirst={isFirst} />;
    default: {
      const _exhaustive: never = change;
      return _exhaustive;
    }
  }
}

// The summary row, and under it the changes while open
export default function SaveBlock(props: SaveBlockProps) {
  const { row, isOpen, onToggle } = props;
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <View className="rounded-md bg-ink-50">
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={row.accessibilityLabel}
        accessibilityState={{ expanded: isOpen }}
        className="flex-row items-center gap-space-3 p-space-3"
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
          {/* Time, and how your share moved */}
          <View className="flex-row justify-between gap-space-2">
            <Text className="text-ink-500 text-caption">{row.time}</Text>
            {row.position && (
              // NOTE - no token for caption at weight 500: the medium family in style
              <Text
                style={[styles.delta, tabularNums]}
                className={cn(
                  "text-caption",
                  SHARE_LINES[row.position.kind].hintText,
                )}
              >
                {row.position.short}
              </Text>
            )}
          </View>
        </View>
        <Chevron size={20} strokeWidth={1.75} color={colors.ink[500]} />
      </Pressable>
      {isOpen && (
        <View className="gap-space-2 px-space-3 pb-space-3">
          <View className="rounded-md bg-card px-space-3">
            {row.changes.map((change, i) => renderChange(change, i === 0))}
          </View>
          {row.shares && <ShareTable rows={row.shares} />}
          {row.position && (
            <PositionLine
              tone={SHARE_LINES[row.position.kind].tone}
              Icon={SHARE_LINES[row.position.kind].Icon}
              text={row.position.text}
              amount={row.position.amount}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  delta: { fontFamily: fontFamily["outfit-medium"] },
});
