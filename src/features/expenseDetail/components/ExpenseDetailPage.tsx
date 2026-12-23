import Avatar from "@/components/Avatar";
import { getExpenseTitle } from "@/domain/expenseTitle";
import {
  ExpensePosition,
  getDisplayName,
  getEditHistorySubtitle,
  getExpensePosition,
  getSplitSummary,
} from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import ConfirmDialog from "@/components/ConfirmDialog";
import EditHistoryTile from "@/features/expenseDetail/components/EditHistoryTile";
import PositionLine from "@/features/expenseDetail/components/PositionLine";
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
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  CircleMinus,
} from "lucide-react-native";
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
  revisions?: { count: number; lastAt: number | null };
  onOpenHistory?: () => void;
  photos: ExpensePhoto[];
  pageHeight: number;
}

const POSITION_ICONS = {
  get: ArrowUpRight,
  owe: ArrowDownLeft,
  neutral: CircleMinus,
};

function ExpensePositionLine(props: {
  position: ExpensePosition;
  currency: Currency;
}) {
  const { position, currency } = props;
  const amount =
    position.tone === "neutral"
      ? undefined
      : `${position.tone === "get" ? "+" : ""}${formatDisplayAmount(
          position.amount,
          currency.symbol,
          currency.decimalDigits,
        )}`;

  return (
    <PositionLine
      tone={position.tone}
      Icon={POSITION_ICONS[position.tone]}
      text={position.label}
      amount={amount}
    />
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
    revisions,
    onOpenHistory,
    photos,
    pageHeight,
  } = props;
  const [aboveHeight, setAboveHeight] = useState(0);
  const preview = usePhotoPreview(photos);
  const photoAdd = usePhotoAdd(expense.id, getPhotoSlots(photos.length).free);
  const markOpacity = useSharedValue(1);
  const markStyle = useAnimatedStyle(() => ({ opacity: markOpacity.get() }));
  const fanScale = getFanScale(pageHeight - aboveHeight);
  if (__DEV__ && fanScale === null && aboveHeight > 0 && photos.length > 0) {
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
    markOpacity.set(
      withDelay(
        motion.markHold,
        withTiming(0, {
          duration: motion.markFade,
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
            {isJustEdited && (
              <Animated.View style={[StyleSheet.absoluteFill, markStyle]}>
                <Icon size={20} strokeWidth={1.75} color={colors.shine[700]} />
              </Animated.View>
            )}
          </View>
          <View className="flex-row">
            <Text className="text-ink-500 text-caption">
              {`${expense.activity.label} · ${formatWeekdayDate(expense.date)}`}
            </Text>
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

      <ExpensePositionLine position={position} currency={currency} />

      {revisions && revisions.count > 0 && (
        <EditHistoryTile
          subtitle={getEditHistorySubtitle(
            revisions.count,
            revisions.lastAt,
            new Date(),
          )}
          onPress={onOpenHistory}
        />
      )}

      <View onLayout={(e) => setAboveHeight(e.nativeEvent.layout.y)}>
        <PhotosSection
          photos={photos}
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
