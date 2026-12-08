import { DaySeries } from "@/features/insights/helpers/buildDaySeries";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";
import { formatDisplayAmount } from "@/utils/currency";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface SpendPairTilesProps {
  series: DaySeries;
  biggest: Expense;
  currency: Currency;
  onPressBiggest?: () => void;
}

export default function SpendPairTiles(props: SpendPairTilesProps) {
  const { series, biggest, currency, onPressBiggest } = props;
  const averageText = formatDisplayAmount(
    series.average,
    currency.symbol,
    currency.decimalDigits,
  );
  // an expense with no description reads as its activity, as on Expenses
  const biggestTitle = getExpenseTitle(biggest);
  const biggestText = formatDisplayAmount(
    biggest.amount,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    <View className="flex-row gap-space-2">
      {/* Per day */}
      <View
        accessible
        className="flex-1 gap-space-1 rounded-lg bg-card p-space-4 shadow-card"
      >
        <Text className="text-ink-500 text-micro">Per day</Text>
        <Text
          numberOfLines={1}
          style={tabularNums}
          className="text-ink-900 text-title"
        >
          {averageText}
        </Text>
        <Text className="text-ink-500 text-caption">
          {series.kind === "ongoing" ? "average so far" : "average"}
        </Text>
      </View>

      {/* Biggest */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Biggest, ${biggestText}, ${biggestTitle}`}
        onPress={onPressBiggest}
        className="flex-1 gap-space-1 rounded-lg bg-ink-900 p-space-4"
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-ink-300 text-micro">Biggest</Text>
          <ChevronRight size={16} color={colors.ink[300]} />
        </View>
        <Text
          numberOfLines={1}
          style={tabularNums}
          className="text-card text-title"
        >
          {biggestText}
        </Text>
        <Text numberOfLines={1} className="text-ink-200 text-caption">
          {biggestTitle}
        </Text>
      </Pressable>
    </View>
  );
}
