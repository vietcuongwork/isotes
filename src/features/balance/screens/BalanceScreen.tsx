import PaymentQrPreviewSheet from "@/components/paymentQr/PaymentQrPreviewSheet";
import PaymentQrView from "@/components/paymentQr/PaymentQrView";
import usePaymentQrFlow from "@/components/paymentQr/usePaymentQrFlow";
import UndoToast from "@/components/UndoToast";
import AllSquareCard from "@/features/balance/components/AllSquareCard";
import BalanceHeader from "@/features/balance/components/BalanceHeader";
import NoExpensesState from "@/features/balance/components/NoExpensesState";
import OneMemberCard from "@/features/balance/components/OneMemberCard";
import PerPersonCard from "@/features/balance/components/PerPersonCard";
import SettleUpCard from "@/features/balance/components/SettleUpCard";
import { getOpenMemberId } from "@/features/balance/helpers/getBalanceView";
import useBalanceScreen from "@/features/balance/hooks/useBalanceScreen";
import RecordPaymentSheet from "@/components/paymentSheet/RecordPaymentSheet";
import { formatPaymentToast } from "@/features/balance/helpers/formatPaymentToast";
import usePaymentToast from "@/features/balance/hooks/usePaymentToast";
import { EXPO_ROUTER } from "@/navigation/route";
import { useTripDrawerStore } from "@/stores/useTripDrawerStore";
import { colors } from "@/themes/color";
import { sortOwnerFirst } from "@/domain/memberHelpers";
import { getPaymentEditMode } from "@/domain/paymentEditMode";
import { PaymentRowView } from "@/domain/paymentHistoryView";
import { Member } from "@/types/TExpense";
import { PaymentSheetMode, TPayment } from "@/types/TPayment";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Menu } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BalanceScreen() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState(false);
  const [sheetMode, setSheetMode] = useState<PaymentSheetMode | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const openDrawer = useTripDrawerStore((state) => state.open);
  const { trip, members, expenses, payments, view } = useBalanceScreen();
  const paymentToast = usePaymentToast();
  const qr = usePaymentQrFlow();
  const router = useRouter();
  const isFocused = useIsFocused();
  if (!isFocused && celebrate) setCelebrate(false);

  const openMemberId = view ? getOpenMemberId(view.people, openId) : null;
  const folded =
    view?.body.kind === "allSquare" && !unfolded
      ? { label: view.body.foldedLabel, onUnfold: () => setUnfolded(true) }
      : undefined;

  const handleToggle = (memberId: string) =>
    setOpenId(memberId === openMemberId ? null : memberId);
  const handlePaymentSaved = (
    payment: TPayment,
    result: { cleared: boolean },
  ) => {
    if (result.cleared) setCelebrate(true);
    const from = members.find((m) => m.id === payment.fromMemberId);
    const to = members.find((m) => m.id === payment.toMemberId);
    if (!trip || !from || !to) return;
    const message = formatPaymentToast({
      from,
      to,
      amount: payment.amount,
      currency: trip.currency,
    });
    paymentToast.show(payment, message);
  };
  const handleEditPayment = (row: PaymentRowView) => {
    if (!trip) return;
    const mode = getPaymentEditMode({
      payment: row.payment,
      expenses,
      payments,
      members,
      currency: trip.currency,
    });
    if (mode) setSheetMode(mode);
  };
  const handleRecordPayment = (member: Member) => {
    const net = view?.nets.find((n) => n.memberId === member.id)?.net ?? 0;
    setSheetMode({
      kind: "free",
      payer: member,
      payees: sortOwnerFirst(members).filter((m) => m.id !== member.id),
      owedTotal: Math.max(0, -net),
    });
  };
  const handleSeeExpenses = (member: Member) => {
    if (trip) router.push(EXPO_ROUTER.PERSON(trip.id, member.id));
  };
  const handleSeeAllPayments = (member: Member) => {
    if (trip) router.push(EXPO_ROUTER.PERSON(trip.id, member.id, "payments"));
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-ink-50">
      {isFocused && <StatusBar style="dark" />}

      <View className="px-space-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          onPress={openDrawer}
          className="-ml-[10px] h-[44px] w-[44px] items-center justify-center"
        >
          <Menu size={24} color={colors.ink[900]} />
        </Pressable>
      </View>

      {trip && view && (
        <ScrollView
          contentContainerClassName="gap-space-8 px-space-5 pb-[120px] pt-space-3"
          showsVerticalScrollIndicator={false}
        >
          <BalanceHeader
            tripName={trip.name}
            subtitle={view.subtitle}
            chip={view.chip}
          />
          {view.body.kind === "oneMember" && <OneMemberCard tripId={trip.id} />}
          {view.body.kind === "noExpenses" && <NoExpensesState />}
          {view.body.kind === "allSquare" && (
            <AllSquareCard
              paymentCount={view.body.paymentCount}
              celebrate={celebrate}
            />
          )}
          {view.body.kind === "balances" && (
            <SettleUpCard
              transfers={view.transfers}
              onMarkPaid={(transfer) =>
                setSheetMode({ kind: "route", transfer })
              }
            />
          )}
          {(view.body.kind === "allSquare" ||
            view.body.kind === "balances") && (
            <PerPersonCard
              people={view.people}
              openMemberId={openMemberId}
              onToggle={handleToggle}
              onSeeExpenses={handleSeeExpenses}
              onSeeAllPayments={handleSeeAllPayments}
              onRecordPayment={handleRecordPayment}
              onEditPayment={handleEditPayment}
              onAddQr={qr.add}
              onOpenQr={qr.open}
              folded={folded}
            />
          )}
        </ScrollView>
      )}

      {trip && (
        <RecordPaymentSheet
          visible={sheetMode !== null}
          mode={sheetMode}
          tripId={trip.id}
          currency={trip.currency}
          nets={view?.nets ?? []}
          onClose={() => setSheetMode(null)}
          onSaved={handlePaymentSaved}
        />
      )}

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

      {paymentToast.toast && (
        <UndoToast
          key={paymentToast.toast.payment.id}
          message={paymentToast.toast.message}
          onUndo={paymentToast.undo}
          bottomClassName="bottom-[108px]"
        />
      )}

      {qr.toast && (
        <UndoToast
          key={qr.toast.memberId}
          message={qr.toast.message}
          onUndo={qr.undo}
          bottomClassName="bottom-[108px]"
        />
      )}
    </SafeAreaView>
  );
}
