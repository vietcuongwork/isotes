import Avatar from "@/components/Avatar";
import { getExpenseTitle } from "@/domain/expenseTitle";
import {
  ExpensePosition,
  getDisplayName,
  getEditedCountLabel,
  getExpensePosition,
  getSplitSummary,
} from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import ConfirmDialog from "@/components/ConfirmDialog";
import PhotosSection from "@/features/expenseDetail/photos/components/PhotosSection";
import {
  getFanScale,
  getPhotoSlots,
} from "@/features/expenseDetail/photos/helpers/photoLayout";
import PhotoPreview from "@/features/expenseDetail/photos/components/PhotoPreview";
import usePhotoAdd from "@/features/expenseDetail/photos/hooks/usePhotoAdd";
import usePhotoPreview from "@/features/expenseDetail/photos/hooks/usePhotoPreview";
import { colors } from "@/themes/color";
import { motion } from "@/themes/motion";
import { fontFamily, tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import { cn } from "@/utils/cn";
import { formatDisplayAmount } from "@/utils/currency";
import { formatWeekdayDate } from "@/utils/date";
import { getInitial } from "@/utils/utils";
import { ChevronRight } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

interface ExpenseDetailPageProps {
  expense: Expense;
  members: Member[];
  currency: Currency;
  ownerId: string;
  isJustEdited?: boolean;
  onOpenSplit?: () => void;
  editCount?: number;
  onOpenHistory?: () => void;
  photos: ExpensePhoto[];
  // The page's height, to fit the photo fan in what the content leaves
  pageHeight: number;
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
  const {
    expense,
    members,
    currency,
    ownerId,
    isJustEdited = false,
    onOpenSplit,
    editCount = 0,
    onOpenHistory,
    photos,
    pageHeight,
  } = props;
  // Height of everything above the photos block, from onLayout
  const [aboveHeight, setAboveHeight] = useState(0);
  const preview = usePhotoPreview(photos);
  const photoAdd = usePhotoAdd(expense.id, getPhotoSlots(photos.length).free);
  const markOpacity = useSharedValue(1);
  const markStyle = useAnimatedStyle(() => ({ opacity: markOpacity.get() }));
  const fanScale = getFanScale(pageHeight - aboveHeight);
  if (__DEV__ && fanScale === null && aboveHeight > 0) {
    console.warn("[photos] fan does not fit");
  }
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

  useEffect(() => {
    if (!isJustEdited) return;
    markOpacity.set(1);
    // Never: with Reduce Motion on, Reanimated skips the delay and the fade, so the mark
    // would never show. An opacity fade moves nothing
    markOpacity.set(
      withDelay(
        motion.markHold,
        withTiming(0, {
          duration: motion.markFade,
          // motion.js is CommonJS, so the tuple types as number[] and can't be spread
          easing: Easing.bezier(
            motion.markFadeEasing[0],
            motion.markFadeEasing[1],
            motion.markFadeEasing[2],
            motion.markFadeEasing[3],
          ),
        }),
        ReduceMotion.Never,
      ),
    );
  }, [isJustEdited, markOpacity]);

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
          <View>
            <Icon size={20} strokeWidth={1.75} color={colors.ink[500]} />
            {/* The gold icon lies over the grey one, so its color fades by opacity */}
            {isJustEdited && (
              <Animated.View style={[StyleSheet.absoluteFill, markStyle]}>
                <Icon size={20} strokeWidth={1.75} color={colors.shine[700]} />
              </Animated.View>
            )}
          </View>
          {/* No gap here: the mark's leading space separates it from the meta text */}
          <View className="flex-row">
            <Text className="text-ink-500 text-caption">
              {`${expense.activity.label} · ${formatWeekdayDate(expense.date)}`}
            </Text>
            {editCount > 0 && (
              // 12 above and below the 20 line reaches a 44 target
              <Pressable
                onPress={onOpenHistory}
                hitSlop={{ top: 12, bottom: 12 }}
                accessibilityRole="button"
                accessibilityLabel={`${getEditedCountLabel(editCount)}, edit history`}
              >
                {/* NOTE - no token for caption at weight 500: caption with the medium family in style */}
                <Text
                  style={styles.markText}
                  className="text-ink-900 text-caption"
                >
                  {` · ${getEditedCountLabel(editCount)}`}
                </Text>
              </Pressable>
            )}
            {/* NOTE - no token for caption at weight 500: caption with the medium
                family in style, as a font-* class loses to text-caption */}
            {isJustEdited && (
              <Animated.Text
                style={[styles.markText, markStyle]}
                className="text-shine-700 text-caption"
              >
                {" · Just edited"}
              </Animated.Text>
            )}
          </View>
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

      {/* The wrapper's top edge is the room the content above leaves */}
      <View onLayout={(e) => setAboveHeight(e.nativeEvent.layout.y)}>
        <PhotosSection
          photos={photos}
          // 0.75 is the floor; a fan that needs less is parked (plan decision Q3)
          scale={fanScale ?? 0.75}
          pendingIds={photoAdd.pendingIds}
          onAdd={photoAdd.add}
          onOpen={preview.open}
        />
      </View>

      <PhotoPreview
        visible={preview.openIndex !== null}
        photos={photos}
        startIndex={preview.openIndex ?? 0}
        onClose={preview.close}
        onRemove={preview.askRemove}
      >
        {preview.confirming && (
          <ConfirmDialog
            title="Remove this photo?"
            body="It's deleted from isotes. The expense stays as it is."
            cancelLabel="Keep it"
            actLabel="Remove"
            onCancel={preview.cancelRemove}
            onAct={preview.confirmRemove}
          />
        )}
      </PhotoPreview>

      {photoAdd.failed && (
        <ConfirmDialog
          variant="failure"
          title="Couldn't save that photo"
          body="Your phone may be out of space. Any other photos you picked were saved."
          cancelLabel="Close"
          actLabel="Try again"
          onCancel={photoAdd.closeFailure}
          onAct={photoAdd.retry}
        />
      )}

      {photoAdd.cameraDenied && (
        <ConfirmDialog
          variant="failure"
          title="Camera is off for isotes"
          body="Turn it on in Settings to photograph receipts."
          cancelLabel="Cancel"
          actLabel="Open Settings"
          onCancel={photoAdd.closeCameraDenied}
          onAct={photoAdd.openSettings}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  markText: { fontFamily: fontFamily["outfit-medium"] },
});
