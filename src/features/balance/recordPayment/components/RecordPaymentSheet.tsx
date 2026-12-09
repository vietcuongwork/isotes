import Avatar from "@/components/Avatar";
import PrimaryButton from "@/components/PrimaryButton";
import {
  BottomSheet,
  BottomSheetScrollView,
  BottomSheetTextInput,
  NumberPadInput,
} from "@/components/sheet-keyboard";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { MemberNet } from "@/features/balance/helpers/settleUp";
import PaymentDateSheet from "@/features/balance/recordPayment/components/PaymentDateSheet";
import { RecordPaymentResult } from "@/features/balance/recordPayment/helpers/getRecordPaymentView";
import useRecordPaymentSheet from "@/features/balance/recordPayment/hooks/useRecordPaymentSheet";
import { colors } from "@/themes/color";
import { fontFamily, tabularNums, textStyle } from "@/themes/typography";
import { Trip } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { PaymentMethod } from "@/types/TPayment";
import { cn } from "@/utils/cn";
import { MAX_INTEGER_DIGITS } from "@/utils/currency";
import { formatDateLabel } from "@/utils/date";
import { getInitial } from "@/utils/utils";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  CircleAlert,
  TextAlignStart,
  TrendingDown,
} from "lucide-react-native";
import { ReactElement, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PaymentSavedHandler = Parameters<
  typeof useRecordPaymentSheet
>[0]["onSaved"];

interface RecordPaymentSheetProps {
  visible: boolean;
  // null once the opener clears it; the sheet keeps the last one while it slides out
  transfer: TransferRow | null;
  trip: Trip;
  /** Every member's net now, so the save can tell if it clears the trip */
  nets: MemberNet[];
  onClose: () => void;
  onSaved?: PaymentSavedHandler;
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

// Multiline (a UITextView) keeps the 24 line height; two lines' height, then it scrolls (A6)
const body = textStyle("body");
// body's role always sets a line (24); the fallback only satisfies the type
const noteLine = body.lineHeight ?? 24;
const noteInputStyle = {
  fontFamily: body.fontFamily,
  fontSize: body.fontSize,
  lineHeight: noteLine,
  maxHeight: noteLine * 2,
  paddingTop: 0,
  paddingBottom: 0,
};

function NoteField(props: { note: string; onChange: (note: string) => void }) {
  const { note, onChange } = props;
  return (
    <View className="min-h-space-12 flex-row items-center gap-space-2 rounded-md bg-ink-100 px-space-4 py-space-3">
      <TextAlignStart size={20} strokeWidth={1.75} color={colors.ink[500]} />
      {/* BottomSheetTextInput: waits for the number pad to leave before raising the
        system keyboard */}
      <BottomSheetTextInput
        // A multiline field's label merges with its placeholder ("Note Note (optional)")
        testID="payment-note"
        value={note}
        onChangeText={onChange}
        placeholder="Note (optional)"
        placeholderTextColor={colors.ink[500]}
        accessibilityLabel="Note"
        multiline
        // The wrapper's "tail" default truncates a multiline field to one line
        lineBreakModeIOS="wordWrapping"
        cursorColor={colors.ink[900]}
        selectionColor={colors.ink[900]}
        className="flex-1 text-ink-900"
        style={noteInputStyle}
      />
    </View>
  );
}

// Opens the child date sheet; defaults to today
function DateRow(props: { date: string; onPress: () => void }) {
  const { date, onPress } = props;
  const label = formatDateLabel(date);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Date, ${label}`}
      className="h-space-12 flex-row items-center gap-space-2 rounded-md bg-ink-100 px-space-4"
    >
      <Calendar size={20} strokeWidth={1.75} color={colors.ink[500]} />
      <Text className="flex-1 text-ink-900 text-body" numberOfLines={1}>
        {label}
      </Text>
      <ChevronDown size={20} strokeWidth={1.75} color={colors.ink[500]} />
    </Pressable>
  );
}

// Inside the amount field: refills the transfer; shine while the amount equals it
function FullAmountChip(props: { isFull: boolean; onPress: () => void }) {
  const { isFull, onPress } = props;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn(
        "h-space-8 justify-center rounded-md px-space-3",
        isFull ? "bg-shine-100" : "bg-card",
      )}
    >
      <Text
        className={cn("text-label", isFull ? "text-shine-700" : "text-ink-900")}
      >
        Full amount
      </Text>
    </Pressable>
  );
}

function OverMessage(props: { message: string }) {
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={props.message}
      className="flex-row items-center gap-space-1"
    >
      <CircleAlert size={16} strokeWidth={1.75} color={colors.owe[600]} />
      {/* NOTE - the board draws 13/20 regular in owe red: caption */}
      <Text className="text-owe-600 text-caption">{props.message}</Text>
    </View>
  );
}

const RESULT_TONES = {
  square: {
    fill: "bg-shine-100",
    text: "text-shine-700",
    color: colors.shine[700],
    Icon: Check,
  },
  get: {
    fill: "bg-get-100",
    text: "text-get-600",
    color: colors.get[600],
    Icon: TrendingDown,
  },
};

// The tinted line of YourPositionLine: read by VoiceOver as one sentence
function ResultLine(props: { result: RecordPaymentResult }) {
  const { result } = props;
  const tone = RESULT_TONES[result.tone];
  const sentence =
    result.tone === "square" ? result.text : `${result.lead} ${result.amount}`;

  return (
    <View
      accessible
      accessibilityLabel={sentence}
      // NOTE - no token for the 48pt height, falling back to min-h-[48px]
      className={cn(
        "-mt-space-2 min-h-[48px] flex-row items-center gap-space-2 rounded-md px-space-4 py-space-3",
        tone.fill,
      )}
    >
      <tone.Icon size={20} strokeWidth={1.75} color={tone.color} />
      {/* NOTE - no token for 14/20 regular and 600: label with the family in style */}
      <Text style={styles.lead} className={cn("shrink text-label", tone.text)}>
        {result.tone === "square" ? (
          result.text
        ) : (
          <>
            {result.lead} <Text style={styles.amount}>{result.amount}</Text>
          </>
        )}
      </Text>
    </View>
  );
}

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "bank", label: "Bank" },
  { id: "other", label: "Other" },
];

// One required choice, Cash preselected; the selected one in shine
function HowChoice(props: {
  method: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}) {
  const { method, onChange } = props;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="How"
      className="flex-row gap-space-2"
    >
      {METHODS.map((option) => {
        const checked = option.id === method;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            // NOTE - no token for the 44pt option height, falling back to h-[44px]
            className={cn(
              "h-[44px] flex-1 items-center justify-center rounded-md",
              checked ? "bg-shine-100" : "bg-ink-100",
            )}
          >
            <Text
              className={cn(
                "text-label",
                checked ? "text-shine-700" : "text-ink-900",
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Its own component so the amount and choices start fresh on every open: the
// sheet unmounts its children while hidden, but RecordPaymentSheet stays mounted
function RecordPaymentContent(props: {
  transfer: TransferRow;
  trip: Trip;
  nets: MemberNet[];
  onPadChange: (isUp: boolean) => void;
  onSaved: PaymentSavedHandler;
}): ReactElement {
  const { transfer, trip, nets, onPadChange, onSaved } = props;

  const {
    view,
    amountInput,
    setAmountInput,
    method,
    setMethod,
    note,
    setNote,
    date,
    setDate,
    save,
  } = useRecordPaymentSheet({
    transfer,
    tripId: trip.id,
    currency: trip.currency,
    nets,
    onSaved,
  });
  const [isDateOpen, setDateOpen] = useState(false);

  // Unmounting with the pad up sends no blur, so let the backdrop work again
  useEffect(() => () => onPadChange(false), [onPadChange]);

  return (
    <>
      <BottomSheetScrollView>
        <View className="gap-space-6 px-space-5 pb-space-8">
          <Text className="text-ink-500 text-caption">
            isotes doesn’t move money. This records that it happened.
          </Text>

          <PairTile
            transfer={transfer}
            pair={view.pair}
            pairSub={view.pairSub}
          />

          {/* Amount */}
          <View className="gap-space-2">
            <Text className="text-ink-500 text-micro">Amount</Text>
            <View
              // NOTE - no token for the 1.5pt over border, falling back to border-[1.5px]
              className={cn(
                "h-space-12 flex-row items-center gap-space-1 rounded-md bg-ink-100 pl-space-4 pr-space-2",
                view.isOver && "border-[1.5px] border-owe-600",
              )}
            >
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
              <FullAmountChip
                isFull={view.isFull}
                onPress={() => setAmountInput(view.initialAmountInput)}
              />
            </View>
            {view.overMessage && <OverMessage message={view.overMessage} />}
          </View>

          {/* How */}
          <View className="gap-space-2">
            <Text className="text-ink-500 text-micro">How</Text>
            <HowChoice method={method} onChange={setMethod} />
            <NoteField note={note} onChange={setNote} />
          </View>

          {/* Date */}
          <View className="gap-space-2">
            <Text className="text-ink-500 text-micro">Date</Text>
            <DateRow date={date} onPress={() => setDateOpen(true)} />
          </View>

          {view.result && <ResultLine result={view.result} />}

          <PrimaryButton
            label="Mark as paid"
            onPress={save}
            disabled={!view.canSave}
          />
        </View>
      </BottomSheetScrollView>

      {/* Child sheet: a sibling of the scroll view, not inside its content */}
      <PaymentDateSheet
        visible={isDateOpen}
        date={date}
        onSelect={setDate}
        onClose={() => setDateOpen(false)}
      />
    </>
  );
}

export default function RecordPaymentSheet(
  props: RecordPaymentSheetProps,
): ReactElement {
  const { visible, transfer, trip, nets, onClose, onSaved } = props;

  const [shownTransfer, setShownTransfer] = useState(transfer);
  // A tap outside does nothing while the pad is up (spec, Sheet closing)
  const [isPadUp, setIsPadUp] = useState(false);
  const safeAreaInsets = useSafeAreaInsets();

  // Keep the last transfer through the close animation (state from props)
  if (transfer && transfer !== shownTransfer) setShownTransfer(transfer);

  const handleSaved: PaymentSavedHandler = (payment, result) => {
    onSaved?.(payment, result);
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
          nets={nets}
          onPadChange={setIsPadUp}
          onSaved={handleSaved}
        />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  lead: { fontFamily: fontFamily["outfit-regular"] },
  amount: { fontFamily: fontFamily["outfit-semibold"], ...tabularNums },
});
