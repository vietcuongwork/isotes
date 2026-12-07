import { NumberPadInput } from "@/components/sheet-keyboard";
import {
  convertToTrip,
  formatRate,
  parseRateInput,
} from "@/domain/currencyLens";
import {
  selectLensCurrency,
  useExpenseSheetStore,
} from "@/stores/useExpenseSheetStore";
import { colors } from "@/themes/color";
import { textStyle } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { cn } from "@/utils/cn";
import {
  formatDisplayAmount,
  MAX_INTEGER_DIGITS,
  parseAmountInput,
} from "@/utils/currency";
import { ChevronsUpDown, CircleAlert, Pencil } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { AmountError } from "@/features/addExpense/hooks/useAddExpenseBottomSheet";
import { getRateLineLabel } from "@/features/addExpense/rate/helpers/rateCopy";

interface AmountFieldProps {
  error: AmountError;
  onFocus: () => void;
  onCurrencyPress: () => void;
  onRatePress: () => void;
}

interface CurrencyChipProps {
  lens: Currency;
  trip: Currency;
  onPress: () => void;
}

const ERROR_MESSAGES: Record<NonNullable<AmountError>, string> = {
  amount: "Enter an amount before saving.",
  rate: "Add a rate to save",
  loading: "Getting the rate, try again in a moment",
};

interface RateLineProps {
  paid: Currency;
  trip: Currency;
  onPress: () => void;
}

// No lineHeight in the style: iOS draws single-line TextInput text low when it is
// set ([[Learn_react-native_textinput-lineheight-ios]]); `height` carries the 52 instead
const hero = textStyle("hero-amount");
const amountInputStyle = {
  fontFamily: hero.fontFamily,
  fontSize: hero.fontSize,
  letterSpacing: hero.letterSpacing,
  fontVariant: hero.fontVariant,
  height: hero.lineHeight,
};

/** Opens Paid in; tinted while the amount is in another currency. */
function CurrencyChip(props: CurrencyChipProps) {
  const { lens, trip, onPress } = props;

  const foreign = lens.code !== trip.code;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        foreign
          ? `Currency, ${lens.name}. The trip uses ${trip.name}.`
          : `Currency, ${lens.name}, the trip currency. Double-tap to change.`
      }
      onPress={onPress}
      // NOTE - no token for the 40pt chip height, falling back to h-[40px]
      className={cn(
        "h-[40px] flex-row items-center gap-space-1 rounded-md pl-space-3 pr-space-2",
        foreign ? "bg-shine-100" : "bg-ink-100",
      )}
    >
      {/* NOTE - the board draws the code at 14/20 weight 600, which has no role: snapped to label (weight 500) */}
      <Text
        className={cn(
          "text-label",
          foreign ? "text-shine-700" : "text-ink-900",
        )}
      >
        {lens.code}
      </Text>
      <ChevronsUpDown
        size={16}
        strokeWidth={1.75}
        color={foreign ? colors.shine[700] : colors.ink[500]}
      />
    </Pressable>
  );
}

/** "= ¥3,240 · €1 = ¥162.0 · Edit rate" (or "· offline rate"), or "Add a rate"; opens the rate sheet. */
function RateLine(props: RateLineProps) {
  const { paid, trip, onPress } = props;

  const amount = useExpenseSheetStore((s) => s.amount);
  const rateInput = useExpenseSheetStore((s) => s.rateInput);
  const sourceKind = useExpenseSheetStore((s) => s.rateSource.kind);

  const isLoading = sourceKind === "loading";
  // Steps 2 and 3 of the starting rate (spec, "Screen copy")
  const isOffline = sourceKind === "cached" || sourceKind === "trip";

  const rate = parseRateInput(rateInput);
  const savedAs =
    rate === null
      ? null
      : formatDisplayAmount(
          convertToTrip(parseAmountInput(amount), rate, trip.decimalDigits),
          trip.symbol,
          trip.decimalDigits,
        );
  const rateText = rate === null ? null : formatRate(rate, paid, trip);
  const label = getRateLineLabel({
    savedAs,
    rate,
    paid,
    trip,
    offline: isOffline,
  });

  // Not a button while the lookup runs: nothing to edit yet
  if (isLoading) {
    return (
      // NOTE - no token for the 44pt line minimum, falling back to min-h-[44px]
      <View
        accessible
        accessibilityLabel="Getting the exchange rate"
        className="min-h-[44px] flex-row items-center"
      >
        <Text className="text-ink-500 text-caption">Getting the rate…</Text>
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      // NOTE - no token for the 44pt line minimum, falling back to min-h-[44px]
      className="min-h-[44px] flex-row flex-wrap items-center gap-space-2"
    >
      {savedAs === null ? (
        <Text className="text-ink-900 text-caption">Add a rate</Text>
      ) : (
        <>
          {/* NOTE - the board draws the value at 13/20 weight 500, which has no role: snapped to caption (weight 400) */}
          <Text className="text-ink-900 text-caption">{`= ${savedAs}`}</Text>
          <Text className="text-ink-500 text-caption">·</Text>
          <Text className="text-ink-500 text-caption">{rateText}</Text>
          <Text className="text-ink-500 text-caption">·</Text>
          <Text className="text-ink-900 text-caption">
            {isOffline ? "offline rate" : "Edit rate"}
          </Text>
        </>
      )}
      <Pencil size={16} strokeWidth={1.75} color={colors.ink[900]} />
    </Pressable>
  );
}

function ErrorText(props: { message: string }) {
  return (
    <View className="flex-row items-center gap-space-2">
      <CircleAlert size={16} color={colors.owe[600]} />
      {/* NOTE - the board draws the error at 13/20 weight 500, which has no role: snapped to caption (weight 400) */}
      <Text className="text-owe-600 text-caption">{props.message}</Text>
    </View>
  );
}

export default function AmountField(props: AmountFieldProps) {
  const { error, onFocus, onCurrencyPress, onRatePress } = props;

  const amount = useExpenseSheetStore((s) => s.amount);
  const setAmount = useExpenseSheetStore((s) => s.setAmount);
  const trip = useExpenseSheetStore((s) => s.currency);
  const lens = useExpenseSheetStore(selectLensCurrency);

  const { decimalDigits } = lens;
  const placeholder = decimalDigits === 0 ? "0" : "0.00";

  return (
    <View className="gap-space-1">
      <View className="flex-row items-center">
        <CurrencyChip lens={lens} trip={trip} onPress={onCurrencyPress} />

        {/* Amount: number pad from the sheet's KeyboardHost; groups "1,234.5" as you type */}
        <NumberPadInput
          className="ml-space-3 flex-1 text-ink-900"
          style={amountInputStyle}
          placeholder={placeholder}
          placeholderTextColor={colors.ink[300]}
          cursorColor={colors.ink[900]}
          // iOS draws the caret in selectionColor
          selectionColor={colors.ink[900]}
          value={amount}
          onChangeText={setAmount}
          grouping
          maxDecimals={decimalDigits}
          maxIntegerDigits={MAX_INTEGER_DIGITS}
          onFocus={onFocus}
        />
      </View>
      {lens.code !== trip.code && (
        <RateLine paid={lens} trip={trip} onPress={onRatePress} />
      )}
      {error !== null && <ErrorText message={ERROR_MESSAGES[error]} />}
    </View>
  );
}
