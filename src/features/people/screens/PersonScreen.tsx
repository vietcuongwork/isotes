import Avatar from "@/components/Avatar";
import BackButton from "@/components/BackButton";
import PaymentQrPreviewSheet from "@/components/paymentQr/PaymentQrPreviewSheet";
import PaymentQrSection from "@/components/paymentQr/PaymentQrSection";
import PaymentQrView from "@/components/paymentQr/PaymentQrView";
import usePaymentQrFlow from "@/components/paymentQr/usePaymentQrFlow";
import PersonBottomSheet from "@/components/person/PersonBottomSheet";
import PersonPaymentsSection from "@/features/people/components/PersonPaymentsSection";
import Raven from "@/components/Raven";
import RecordPaymentSheet from "@/components/paymentSheet/RecordPaymentSheet";
import UndoToast from "@/components/UndoToast";
import { getPaymentEditMode } from "@/domain/paymentEditMode";
import { PaymentRowView } from "@/domain/paymentHistoryView";
import { PaymentSheetMode } from "@/types/TPayment";
import { TripCardState } from "@/domain/tripBalance";
import { formatExpenseCount } from "@/domain/tripFormat";
import usePersonScreen from "@/features/people/hooks/usePersonScreen";
import { colors } from "@/themes/color";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { router } from "expo-router";
import { Pencil, UserMinus } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// get, owe and square badge tones; square is the board's shine pair
const BADGE_CLASS: Record<
  Exclude<TripCardState, "empty">,
  { pill: string; text: string }
> = {
  get: { pill: "bg-get-100", text: "text-get-600" },
  owe: { pill: "bg-owe-100", text: "text-owe-600" },
  square: { pill: "bg-shine-100", text: "text-shine-700" },
};

type PersonExpenseRow = ReturnType<typeof usePersonScreen>["rows"][number];

function PersonExpenseList(props: {
  rows: PersonExpenseRow[];
  isOwner: boolean;
}) {
  const { rows, isOwner } = props;
  return (
    <>
      {/* List header */}
      <View className="flex-row justify-between px-space-1 pb-space-2">
        <Text className="text-ink-500 text-micro">Expenses</Text>
        <Text className="text-ink-500 text-micro">
          {isOwner ? "Your share" : "Their share"}
        </Text>
      </View>

      <View className="rounded-lg bg-card px-space-4 shadow-card">
        {rows.map((row, index) => (
          <View
            key={row.id}
            accessible
            accessibilityLabel={`${row.title}, ${row.meta}, ${row.share}`}
            className={cn(
              "flex-row items-center gap-space-3 py-space-3",
              index > 0 && "border-t border-ink-100",
            )}
          >
            <View className="min-w-0 flex-1">
              <Text className="text-ink-900 text-body" numberOfLines={1}>
                {row.title}
              </Text>
              <Text className="text-ink-500 text-caption">{row.meta}</Text>
            </View>
            <Text className="text-ink-900 text-amount">{row.share}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

function RemoveFooter(props: {
  canRemove: boolean;
  stayReason: string;
  onRemove: () => void;
}) {
  const { canRemove, stayReason, onRemove } = props;
  return (
    <View className="border-t border-ink-200 bg-ink-50 px-space-5 pb-space-8 pt-space-3">
      {/* NOTE - no token for the 52pt pill height, falling back to h-[52px] (as the People board's Add person row) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Remove from trip"
        accessibilityHint={canRemove ? undefined : stayReason}
        accessibilityState={{ disabled: !canRemove }}
        disabled={!canRemove}
        onPress={onRemove}
        className={cn(
          "h-[52px] flex-row items-center justify-center gap-space-2 rounded-pill",
          canRemove ? "bg-owe-100" : "bg-ink-100",
        )}
      >
        <UserMinus
          size={20}
          strokeWidth={1.75}
          color={canRemove ? colors.owe[600] : colors.ink[300]}
        />
        <Text
          className={cn(
            "text-label",
            canRemove ? "text-owe-600" : "text-ink-300",
          )}
        >
          Remove from trip
        </Text>
      </Pressable>
      {!canRemove && (
        <Text className="pt-space-2 text-center text-ink-500 text-caption">
          {stayReason}
        </Text>
      )}
    </View>
  );
}

export default function PersonScreen() {
  const {
    tripId,
    members,
    expenses,
    payments,
    currency,
    person,
    rows,
    history,
    scrollToPayments,
    count,
    badge,
    handleRemove,
    canRemove,
    hasFooter,
  } = usePersonScreen();
  const [isEditOpen, setEditOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<PaymentSheetMode | null>(null);
  const qr = usePaymentQrFlow();
  const scrollRef = useRef<ScrollView>(null);
  const hasScrolledRef = useRef(false);

  // The section's y is known once it lays out; jump there once, for "See all"
  const handlePaymentsLayout = (event: LayoutChangeEvent) => {
    if (!scrollToPayments || hasScrolledRef.current) return;
    hasScrolledRef.current = true;
    scrollRef.current?.scrollTo({
      y: event.nativeEvent.layout.y,
      animated: false,
    });
  };

  const handleEditPayment = (row: PaymentRowView) => {
    const mode = getPaymentEditMode({
      payment: row.payment,
      expenses,
      payments,
      members,
      currency,
    });
    if (mode) setSheetMode(mode);
  };

  if (!person) return null; // the hook's effect goes back to People

  const { name, isOwner, expenseCount } = person;
  const stayReason = `${name} is in ${formatExpenseCount(expenseCount)}, so they stay in the trip`;

  return (
    <>
      <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
        {/* Back */}
        <View className="px-space-5 pt-space-2">
          <BackButton onPress={() => router.back()} />
        </View>

        {/* Top */}
        <View className="items-center gap-space-2 px-space-5 pt-space-4">
          {/* Avatar, tapped to edit */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${name}`}
            onPress={() => setEditOpen(true)}
          >
            <Avatar
              label={getInitial(name)}
              color={person.memberColor}
              ringClassName="p-0"
              innerViewClassName="h-space-16 w-space-16"
              textClassName="text-initial-xl"
            />
            {/* NOTE - no token for the 32pt badge and its 2pt border (board values), falling back to h-[32px] w-[32px] border-2 */}
            <View className="absolute -bottom-space-1 -right-space-1 h-[32px] w-[32px] items-center justify-center rounded-pill border-2 border-ink-50 bg-ink-100">
              <Pencil size={16} strokeWidth={1.75} color={colors.ink[900]} />
            </View>
          </Pressable>
          <Text
            accessibilityRole="header"
            className="text-center text-ink-900 text-title"
          >
            {name}
          </Text>
          <View className="flex-row items-center gap-space-2">
            <Text className="text-ink-500 text-caption">{count}</Text>
            {badge && (
              // NOTE - no token for the badge's 2pt vertical padding, falling back to py-[2px]
              <View
                className={cn(
                  "rounded-pill px-space-3 py-[2px]",
                  BADGE_CLASS[badge.tone].pill,
                )}
              >
                <Text
                  className={cn("text-label", BADGE_CLASS[badge.tone].text)}
                >
                  {badge.text}
                </Text>
              </View>
            )}
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName="px-space-5 pb-space-8 pt-space-6"
        >
          <PaymentQrSection
            member={person}
            onAdd={() => qr.add(person)}
            onOpen={() => qr.open(person)}
          />
          <PersonPaymentsSection
            history={history}
            onLayout={handlePaymentsLayout}
            onEditPayment={handleEditPayment}
          />
          {rows.length === 0 ? (
            /* Empty */
            <View className="gap-space-2">
              <Text className="text-ink-900 text-label">
                Not in any expense yet
              </Text>
              <Text className="text-ink-500 text-caption">
                {isOwner
                  ? "Expenses you're part of show up here."
                  : `Expenses ${name} is part of show up here.`}
              </Text>
              {/* NOTE - no token for the raven's 96pt height and -20 right lean (board) */}
              <View className="-mr-[20px] self-end">
                <Raven pose="peeking" height={96} />
              </View>
            </View>
          ) : (
            <PersonExpenseList rows={rows} isOwner={isOwner} />
          )}
        </ScrollView>

        {hasFooter && (
          <RemoveFooter
            canRemove={canRemove}
            stayReason={stayReason}
            onRemove={handleRemove}
          />
        )}

        {qr.toast && (
          <UndoToast
            key={qr.toast.memberId}
            message={qr.toast.message}
            onUndo={qr.undo}
          />
        )}
      </SafeAreaView>
      <RecordPaymentSheet
        visible={sheetMode !== null}
        mode={sheetMode}
        tripId={tripId}
        currency={currency}
        nets={[]}
        onClose={() => setSheetMode(null)}
      />
      {qr.step.kind === "preview" && (
        <PaymentQrPreviewSheet
          visible={qr.visible}
          member={qr.step.member}
          result={qr.step.result}
          mode={qr.step.mode}
          onSave={qr.save}
          onChooseAnother={qr.chooseAnother}
          onClose={qr.close}
          onAfterClose={qr.handleAfterClose}
        />
      )}
      {qr.step.kind === "view" && (
        <PaymentQrView
          visible={qr.visible}
          member={qr.step.member}
          onReplace={qr.replace}
          onRemove={qr.remove}
          onClose={qr.close}
          onAfterClose={qr.handleAfterClose}
        />
      )}
      {/* A sibling of the avatar button, not a child: touches in a Modal bubble through React parents */}
      <PersonBottomSheet
        visible={isEditOpen}
        onClose={() => setEditOpen(false)}
        mode="edit"
        member={person}
      />
    </>
  );
}
