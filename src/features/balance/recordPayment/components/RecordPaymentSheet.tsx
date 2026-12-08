import Avatar from "@/components/Avatar";
import PrimaryButton from "@/components/PrimaryButton";
import {
  BottomSheet,
  BottomSheetScrollView,
  NumberPadInput,
} from "@/components/sheet-keyboard";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import useRecordPaymentSheet from "@/features/balance/recordPayment/hooks/useRecordPaymentSheet";
import { colors } from "@/themes/color";
import { tabularNums, textStyle } from "@/themes/typography";
import { Trip } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";
import { MAX_INTEGER_DIGITS } from "@/utils/currency";
import { getInitial } from "@/utils/utils";
import { ArrowRight } from "lucide-react-native";
import { ReactElement, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface RecordPaymentSheetProps {
  visible: boolean;
  // null once the opener clears it; the sheet keeps the last one while it slides out
  transfer: TransferRow | null;
  trip: Trip;
  onClose: () => void;
  onSaved?: (payment: TPayment) => void;
}

// No lineHeight on a single-line TextInput: iOS draws the text low
// ([[Learn_react-native_textinput-lineheight-ios]]); `height` carries the 28
const amountText = textStyle("amount-lg");
const amountInputStyle = {
  fontFamily: amountText.fontFamily,
  fontSize: amountText.fontSize,
  fontVariant: amountText.fontVariant,
  height: amountText.lineHeight,
};

// SettleUpCard's TransferAvatar: 32 pt, the initial in initial-md
function PairAvatar(props: { member: Member }) {
  const { member } = props;
  return (
    <Avatar
      label={getInitial(member.name)}
      color={member.memberColor}
      ringClassName="p-0"
      innerViewClassName="h-space-8 w-space-8"
      textClassName="text-initial-md"
    />
  );
}

function PairTile(props: {
  transfer: TransferRow;
  pair: string;
  pairSub: string;
}) {
  const { transfer, pair, pairSub } = props;
  return (
    <View
      accessible
      accessibilityLabel={`${pair}, ${pairSub}`}
      className="flex-row items-center gap-space-3 rounded-md bg-ink-50 p-space-3"
    >
      <View className="flex-row items-center gap-space-1">
        <PairAvatar member={transfer.from} />
        <ArrowRight size={16} color={colors.ink[500]} strokeWidth={1.75} />
        <PairAvatar member={transfer.to} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-ink-900 text-body">{pair}</Text>
        <Text className="text-ink-500 text-caption" style={tabularNums}>
          {pairSub}
        </Text>
      </View>
    </View>
  );
}

// Its own component so the amount and choices start fresh on every open: the
// sheet unmounts its children while hidden, but RecordPaymentSheet stays mounted
function RecordPaymentContent(props: {
  transfer: TransferRow;
  trip: Trip;
  onPadChange: (isUp: boolean) => void;
  onSaved: (payment: TPayment) => void;
}): ReactElement {
  const { transfer, trip, onPadChange, onSaved } = props;

  const { view, amountInput, setAmountInput, save } = useRecordPaymentSheet({
    transfer,
    tripId: trip.id,
    currency: trip.currency,
    onSaved,
  });

  // Unmounting with the pad up sends no blur, so let the backdrop work again
  useEffect(() => () => onPadChange(false), [onPadChange]);

  return (
    <BottomSheetScrollView>
      <View className="gap-space-6 px-space-5 pb-space-8">
        <Text className="text-ink-500 text-caption">
          isotes doesn’t move money. This records that it happened.
        </Text>

        <PairTile transfer={transfer} pair={view.pair} pairSub={view.pairSub} />

        {/* Amount */}
        <View className="gap-space-2">
          <Text className="text-ink-500 text-micro">Amount</Text>
          <View className="h-space-12 flex-row items-center gap-space-1 rounded-md bg-ink-100 pl-space-4 pr-space-2">
            <Text className="text-ink-500 text-amount-lg">
              {trip.currency.symbol}
            </Text>
            <NumberPadInput
              testID="payment-amount"
              accessibilityLabel="Amount"
              className="flex-1 text-ink-900"
              style={amountInputStyle}
              cursorColor={colors.ink[900]}
              // iOS draws the caret in selectionColor
              selectionColor={colors.ink[900]}
              value={amountInput}
              onChangeText={setAmountInput}
              grouping
              maxDecimals={trip.currency.decimalDigits}
              maxIntegerDigits={MAX_INTEGER_DIGITS}
              onFocus={() => onPadChange(true)}
              onBlur={() => onPadChange(false)}
            />
          </View>
        </View>

        <PrimaryButton
          label="Mark as paid"
          onPress={save}
          disabled={!view.canSave}
        />
      </View>
    </BottomSheetScrollView>
  );
}

export default function RecordPaymentSheet(
  props: RecordPaymentSheetProps,
): ReactElement {
  const { visible, transfer, trip, onClose, onSaved } = props;

  const [shownTransfer, setShownTransfer] = useState(transfer);
  // A tap outside does nothing while the pad is up (spec, Sheet closing)
  const [isPadUp, setIsPadUp] = useState(false);
  const safeAreaInsets = useSafeAreaInsets();

  // Keep the last transfer through the close animation (state from props)
  if (transfer && transfer !== shownTransfer) setShownTransfer(transfer);

  const handleSaved = (payment: TPayment) => {
    onSaved?.(payment);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Mark as paid"
      titleSize="title"
      showCloseButton
      closeAccessibilityLabel="Cancel"
      closeOnBackdropPress={!isPadUp}
      safeAreaInsets={safeAreaInsets}
    >
      {shownTransfer && (
        <RecordPaymentContent
          transfer={shownTransfer}
          trip={trip}
          onPadChange={setIsPadUp}
          onSaved={handleSaved}
        />
      )}
    </BottomSheet>
  );
}
