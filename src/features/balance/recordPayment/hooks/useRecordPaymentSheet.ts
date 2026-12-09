import { toDateId } from "@marceloterreiro/flash-calendar";
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import { insertPayment } from "@/db/payments";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { MemberNet } from "@/features/balance/helpers/settleUp";
import { clearsTrip } from "@/features/balance/recordPayment/helpers/clearsTrip";
import { getRecordPaymentView } from "@/features/balance/recordPayment/helpers/getRecordPaymentView";
import { Currency } from "@/types/TCreateTrip";
import { PaymentMethod, TPayment } from "@/types/TPayment";

// Local state, not a store: the sheet opens with a full pair and amount and
// drops everything on close (spec; ADR 0004 covers drafts that outlive a sheet)
export default function useRecordPaymentSheet(input: {
  transfer: TransferRow;
  tripId: string;
  currency: Currency;
  /** Every member's net before this payment, for the clearing check */
  nets: MemberNet[];
  onSaved: (payment: TPayment, result: { cleared: boolean }) => void;
}) {
  const { transfer, tripId, currency, nets, onSaved } = input;

  const [amountInput, setAmountInput] = useState(
    () =>
      getRecordPaymentView({ transfer, amountInput: "", currency })
        .initialAmountInput,
  );
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(() => toDateId(new Date()));

  // A second tap while the insert is pending would record the payment twice
  const isSavingRef = useRef(false);

  const view = getRecordPaymentView({ transfer, amountInput, currency });

  const save = async () => {
    if (isSavingRef.current || !view.canSave) return;
    isSavingRef.current = true;
    // From the nets before the insert, so a live re-render can't change the answer
    const cleared = clearsTrip({
      nets,
      payment: {
        fromMemberId: transfer.from.id,
        toMemberId: transfer.to.id,
        amount: view.amount,
      },
      decimalDigits: currency.decimalDigits,
    });
    try {
      const payment = await insertPayment({
        tripId,
        fromMemberId: transfer.from.id,
        toMemberId: transfer.to.id,
        amount: view.amount,
        method,
        note: note.trim() || null,
        date,
      });
      if (cleared) {
        // Not awaited: the save never waits on the buzz, and a failed one is dropped
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
      onSaved(payment, { cleared });
    } finally {
      isSavingRef.current = false;
    }
  };

  return {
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
  };
}
