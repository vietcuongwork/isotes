import { getExpenseTitle } from "@/domain/expenseTitle";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";
import { formatDisplayAmount } from "@/utils/currency";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface SpentSoFarTileProps {
  total: number;
  biggest: Expense;
  currency: Currency;
  onPress?: () => void;
}

// The one-day state's single tile, in place of the Per day and Biggest pair.
// Its tap opens the biggest expense on Expenses, as Biggest does (decision 10)
export default function SpentSoFarTile(props: SpentSoFarTileProps) {
  const { total, biggest, currency, onPress } = props;
  const totalText = formatDisplayAmount(
    total,
    currency.symbol,
    currency.decimalDigits,
  );
  // "{description} · {activity}", or the activity alone with no description
  const caption = biggest.description
    ? `${biggest.description} · ${biggest.activity.label}`
    : getExpenseTitle(biggest);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Spent so far, ${totalText}, ${caption}`}
      onPress={onPress}
      className="flex-row items-center gap-space-3 rounded-lg bg-ink-900 p-space-4"
    >
      <View className="flex-1 gap-space-1">
        <Text className="text-ink-300 text-micro">Spent so far</Text>
        <Text
          numberOfLines={1}
          style={tabularNums}
          className="text-card text-title"
        >
          {totalText}
        </Text>
        <Text numberOfLines={1} className="text-ink-200 text-caption">
          {caption}
        </Text>
      </View>
      <ChevronRight size={20} color={colors.ink[300]} />
    </Pressable>
  );
}
