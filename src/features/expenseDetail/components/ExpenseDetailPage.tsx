import Avatar from "@/components/Avatar";
import { getExpenseTitle } from "@/domain/expenseTitle";
import {
  ExpensePosition,
  getDisplayName,
  getExpensePosition,
  getSplitSummary,
} from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";
import { formatDisplayAmount } from "@/utils/currency";
import { formatWeekdayDate } from "@/utils/date";
import { getInitial } from "@/utils/utils";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface ExpenseDetailPageProps {
  expense: Expense;
  members: Member[];
  currency: Currency;
  ownerId: string;
  onOpenSplit?: () => void;
}

const POSITION_CLASSES: Record<
  ExpensePosition["tone"],
  { pill: string; text: string }
> = {
  owe: { pill: "bg-owe-100", text: "text-owe-600" },
  get: { pill: "bg-get-100", text: "text-get-600" },
  neutral: { pill: "bg-ink-100", text: "text-ink-700" },
};

function PositionLine(props: {
  position: ExpensePosition;
  currency: Currency;
}) {
  const { position, currency } = props;
  const classes = POSITION_CLASSES[position.tone];
  const amount =
    position.tone === "neutral"
      ? null
      : `${position.tone === "get" ? "+" : ""}${formatDisplayAmount(
          position.amount,
          currency.symbol,
          currency.decimalDigits,
        )}`;

  return (
    <View
      accessible
      accessibilityLabel={[position.label, amount].filter(Boolean).join(" ")}
      className={cn(
        "flex-row items-center justify-between rounded-lg px-space-4 py-space-3",
        classes.pill,
      )}
    >
      <Text className={cn("text-label", classes.text)}>{position.label}</Text>
      {amount && (
        <Text style={tabularNums} className={cn("text-amount", classes.text)}>
          {amount}
        </Text>
      )}
    </View>
  );
}

export default function ExpenseDetailPage(props: ExpenseDetailPageProps) {
  const { expense, members, currency, ownerId, onOpenSplit } = props;
  const { Icon } = expense.activity;
  const title = getExpenseTitle(expense);
  const payer = members.find((m) => m.id === expense.paidByMemberId);
  const payerName = payer ? getDisplayName(payer) : "";
  const amount = formatDisplayAmount(
    expense.amount,
    currency.symbol,
    currency.decimalDigits,
  );
  const splitMembers = expense.splits
    .map((s) => members.find((m) => m.id === s.memberId))
    .filter((m): m is Member => m !== undefined);
  const summary = getSplitSummary({ expense, currency });
  const position = getExpensePosition({
    expense,
    splits: expense.splits,
    ownerId,
    payerName: payer?.name ?? "",
    decimalDigits: currency.decimalDigits,
  });

  return (
    <View className="gap-space-4 px-space-5 pt-space-6">
      {/* Hero: amount, title, icon + meta, left-aligned (canvas 08) */}
      <View className="gap-space-1">
        <Text
          style={tabularNums}
          className="text-ink-900 text-hero-amount"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {amount}
        </Text>
        <Text numberOfLines={2} className="text-ink-900 text-heading">
          {title}
        </Text>
        <View className="mt-space-1 flex-row items-center gap-space-2">
          <Icon size={20} strokeWidth={1.75} color={colors.ink[500]} />
          <Text className="text-ink-500 text-caption">
            {`${expense.activity.label} · ${formatWeekdayDate(expense.date)}`}
          </Text>
        </View>
      </View>

      {/* Card: Paid by and the split row. Side padding sits on each row so the
          split row's pressed fill reaches both card edges */}
      <View className="rounded-lg bg-card shadow-card">
        <View className="flex-row items-center gap-space-3 px-space-4 py-space-3">
          {payer && (
            <Avatar label={getInitial(payer.name)} color={payer.memberColor} />
          )}
          <Text className="min-w-0 flex-1 text-ink-900 text-label">
            {`${payerName} paid`}
          </Text>
          <Text style={tabularNums} className="text-ink-900 text-amount">
            {amount}
          </Text>
        </View>
        <View className="mx-space-4 border-t border-ink-100" />

        {/* Split row: rounded-b-lg instead of overflow-hidden on the card, which would clip its iOS shadow */}
        <Pressable
          onPress={onOpenSplit}
          accessibilityRole="button"
          accessibilityLabel={summary.accessibilityLabel}
          className="flex-row items-center gap-space-3 rounded-b-lg px-space-4 py-space-3 active:bg-ink-100"
        >
          <View className="flex-row">
            {splitMembers.slice(0, 4).map((m, i) => (
              <View key={m.id} className={cn(i > 0 && "-ml-space-2")}>
                <Avatar
                  label={getInitial(m.name)}
                  color={m.memberColor}
                  ringClassName="bg-card"
                />
              </View>
            ))}
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-ink-900 text-label">{summary.label}</Text>
            <Text style={tabularNums} className="text-ink-500 text-caption">
              {summary.result}
            </Text>
          </View>
          <ChevronRight size={20} strokeWidth={1.75} color={colors.ink[500]} />
        </Pressable>
      </View>

      <PositionLine position={position} currency={currency} />
    </View>
  );
}
