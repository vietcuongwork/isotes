import { OtherCurrencies } from "@/features/insights/helpers/summarizeOtherCurrencies";
import { colors } from "@/themes/color";
import { Currency } from "@/types/TCreateTrip";
import { formatDisplayAmount } from "@/utils/currency";
import { Globe } from "lucide-react-native";
import { Text, View } from "react-native";

interface OtherCurrencyNoteProps {
  otherCurrencies: OtherCurrencies;
  currency: Currency;
}

// "USD", "USD and GBP", "USD, GBP and THB"
function joinCodes(codes: string[]): string {
  if (codes.length <= 1) return codes.join("");
  return `${codes.slice(0, -1).join(", ")} and ${codes[codes.length - 1]}`;
}

export default function OtherCurrencyNote(props: OtherCurrencyNoteProps) {
  const { otherCurrencies, currency } = props;
  const amountText = formatDisplayAmount(
    otherCurrencies.amount,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    <View className="flex-row items-center gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <Globe size={20} color={colors.ink[500]} />
      <Text className="min-w-0 flex-1 text-ink-700 text-caption">
        {`${amountText} was paid in ${joinCodes(otherCurrencies.codes)} and is shown in ${currency.code} at the rate saved with each expense`}
      </Text>
    </View>
  );
}
