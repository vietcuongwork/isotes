import { toDateId } from "@marceloterreiro/flash-calendar";
import { useRef, useState } from "react";
import { insertPayment } from "@/db/payments";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { getRecordPaymentView } from "@/features/balance/recordPayment/helpers/getRecordPaymentView";
import { Currency } from "@/types/TCreateTrip";
import { PaymentMethod, TPayment } from "@/types/TPayment";

// Local state, not a store: the sheet opens with a full pair and amount and
// drops everything on close (spec; ADR 0004 covers drafts that outlive a sheet)
export default function useRecordPaymentSheet(input: {
  transfer: TransferRow;
  tripId: string;
  currency: Currency;
  onSaved: (payment: TPayment) => void;
}) {
  const { transfer, tripId, currency, onSaved } = input;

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
      onSaved(payment);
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
