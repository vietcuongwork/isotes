import PrimaryButton from "@/components/PrimaryButton";
import {
  BottomSheet,
  BottomSheetScrollView,
  NumberPadInput,
} from "@/components/sheet-keyboard";
import {
  convertToTrip,
  parseRateInput,
  RATE_MAX_DECIMALS,
} from "@/domain/currencyLens";
import {
  selectLensCurrency,
  useExpenseSheetStore,
} from "@/stores/useExpenseSheetStore";
import { colors } from "@/themes/color";
import { textStyle } from "@/themes/typography";
import { formatDisplayAmount, parseAmountInput } from "@/utils/currency";
import { cn } from "@/utils/cn";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { ReactElement, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getRateNote } from "../helpers/rateCopy";

interface ExchangeRateBottomSheetProps {
  visible: boolean;
  onClose: () => void;
}

interface RateSummaryProps {
  paidLabel: string;
  savedLabel: string;
}

const RATE_MAX_INTEGER_DIGITS = 9;
// The pad slides over a docked sheet, so the sheet is tall enough to keep the
// field, note, summary and button above it; its top edge matches Paid in's
const SHEET_TOP = 100;

// No lineHeight in the style: iOS draws single-line TextInput text low when it is
// set ([[Learn_react-native_textinput-lineheight-ios]]); the field's height centres it
const rateText = textStyle("title");
const rateInputStyle = {
  fontFamily: rateText.fontFamily,
  fontSize: rateText.fontSize,
  letterSpacing: rateText.letterSpacing,
  fontVariant: rateText.fontVariant,
};

/** "You paid" and "Saved as", read by VoiceOver as one line. */
function RateSummary(props: RateSummaryProps) {
  const { paidLabel, savedLabel } = props;

  return (
    <View
      accessible
      accessibilityLabel={`You paid ${paidLabel}, saved as ${savedLabel}`}
      className="flex-row gap-space-4 rounded-lg bg-ink-50 p-space-4"
    >
      <View className="flex-1 gap-space-1">
        <Text className="text-ink-500 text-micro">You paid</Text>
        <Text className="text-ink-900 text-amount-lg">{paidLabel}</Text>
      </View>
      <View className="flex-1 gap-space-1">
        <Text className="text-ink-500 text-micro">Saved as</Text>
        <Text className="text-ink-900 text-amount-lg">{savedLabel}</Text>
      </View>
    </View>
  );
}

// Its own component so the typed rate starts from the saved one on every open:
// the sheet unmounts its children while hidden
function ExchangeRateContent(props: { onClose: () => void }): ReactElement {
  const { onClose } = props;

  const rateInput = useExpenseSheetStore((s) => s.rateInput);
  const rateSource = useExpenseSheetStore((s) => s.rateSource);
  const setRate = useExpenseSheetStore((s) => s.setRate);
  const amount = useExpenseSheetStore((s) => s.amount);
  const date = useExpenseSheetStore((s) => s.date);
  const trip = useExpenseSheetStore((s) => s.currency);
  const paid = useExpenseSheetStore(selectLensCurrency);
  // Only "Use this rate" writes it back; Close keeps the previous rate
  const [text, setText] = useState(rateInput);

  const rate = parseRateInput(text);
  const paidAmount = parseAmountInput(amount);
  const paidLabel = formatDisplayAmount(
    paidAmount,
    paid.symbol,
    paid.decimalDigits,
  );
  const note = getRateNote({
    source: rateSource,
    edited: text !== rateInput,
    hasRate: rate !== null,
    today: toDateId(new Date()),
    date,
  });
  const savedLabel =
    rate === null
      ? "—"
      : formatDisplayAmount(
          convertToTrip(paidAmount, rate, trip.decimalDigits),
          trip.symbol,
          trip.decimalDigits,
        );

  const handleUse = () => {
    setRate(text, { kind: "typed" });
    onClose();
  };

  return (
    <BottomSheetScrollView>
      <View className="gap-space-4 px-space-5 pb-space-5 pt-space-2">
        {/* Rate: one paid unit = the typed trip amount */}
        <View className="flex-row items-center gap-space-3">
          <Text className="text-ink-900 text-title">{`${paid.symbol}1 =`}</Text>
          {/* NOTE - no token for the 56pt field and its 1.5pt border, falling back to h-[56px] and border-[1.5px] (this field's own size) */}
          <View className="h-[56px] flex-1 flex-row items-center gap-space-1 rounded-md border-[1.5px] border-ink-900 bg-ink-100 px-space-4">
            <Text className="text-ink-500 text-title">{trip.symbol}</Text>
            <NumberPadInput
              accessibilityLabel={`${trip.name} per ${paid.name}`}
              className="h-full flex-1 text-ink-900"
              style={rateInputStyle}
              placeholder="0"
              placeholderTextColor={colors.ink[300]}
              cursorColor={colors.ink[900]}
              // iOS draws the caret in selectionColor
              selectionColor={colors.ink[900]}
              value={text}
              onChangeText={setText}
              grouping
              maxDecimals={RATE_MAX_DECIMALS}
              maxIntegerDigits={RATE_MAX_INTEGER_DIGITS}
            />
          </View>
        </View>

        {/* An offline rate's note is drawn darker (board state `offline`) */}
        <Text
          className={cn(
            "text-caption",
            note.tone === "strong" ? "text-ink-700" : "text-ink-500",
          )}
        >
          {note.text}
        </Text>

        <RateSummary paidLabel={paidLabel} savedLabel={savedLabel} />

        <PrimaryButton
          label="Use this rate"
          onPress={handleUse}
          disabled={rate === null}
        />
      </View>
    </BottomSheetScrollView>
  );
}

/** The rate a foreign expense converts at, typed by hand. */
export default function ExchangeRateBottomSheet(
  props: ExchangeRateBottomSheetProps,
): ReactElement {
  const { visible, onClose } = props;

  const safeAreaInsets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Exchange rate"
      titleSize="title"
      showCloseButton
      snapPoints={[windowHeight - SHEET_TOP]}
      safeAreaInsets={safeAreaInsets}
    >
      <ExchangeRateContent onClose={onClose} />
    </BottomSheet>
  );
}
