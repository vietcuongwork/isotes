import { getMemberNetForExpense } from "@/domain/tripBalance";
import {
  ExpenseDay,
  formatDayHeader,
} from "@/features/expenses/helpers/expensesHelpers";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";
import { formatDisplayAmount } from "@/utils/currency";
import { useRef } from "react";
import { Text, View } from "react-native";
import ExpenseRow from "./ExpenseRow";

interface ExpenseDayCardProps {
  day: ExpenseDay;
  members: Member[];
  viewerMemberId: string;
  currency: Currency;
  now: Date;
  onRowLayout?: (expenseId: string, bottom: number) => void;
}

export default function ExpenseDayCard(props: ExpenseDayCardProps) {
  const { day, members, viewerMemberId, currency, now, onRowLayout } = props;
  const rowsTop = useRef<number | undefined>(undefined);
  const rowBottoms = useRef(new Map<string, number>());
  const reportRows = () => {
    const top = rowsTop.current;
    if (top === undefined || !onRowLayout) return;
    rowBottoms.current.forEach((bottom, expenseId) =>
      onRowLayout(expenseId, top + bottom),
    );
  };

  return (
    <View className="gap-space-2">
      <View className="flex-row items-baseline justify-between">
        <Text accessibilityRole="header" className="text-ink-900 text-heading">
          {formatDayHeader(day.dateId, now)}
        </Text>
        <Text style={tabularNums} className="text-ink-500 text-caption">
          {formatDisplayAmount(
            day.total,
            currency.symbol,
            currency.decimalDigits,
          )}
        </Text>
      </View>

      <View
        onLayout={(event) => {
          rowsTop.current = event.nativeEvent.layout.y;
          reportRows();
        }}
        className="rounded-lg bg-card px-space-4 py-space-1 shadow-card"
      >
        {day.expenses.map((expense, index) => (
          <View
            key={expense.id}
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              rowBottoms.current.set(expense.id, y + height);
              reportRows();
            }}
            className={cn(index > 0 && "border-t border-ink-100")}
          >
            <ExpenseRow
              expense={expense}
              payer={
                members.find(
                  (member) => member.id === expense.paidByMemberId,
                ) ?? members[0]
              }
              viewerNet={getMemberNetForExpense(
                expense,
                expense.splits,
                viewerMemberId,
              )}
              currency={currency}
            />
          </View>
        ))}
      </View>
    </View>
  );
}
