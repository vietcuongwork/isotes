import { toDateId } from "@marceloterreiro/flash-calendar";
import * as Haptics from "expo-haptics";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { insertPayment } from "@/db/payments";
import { TransferRow, PaymentMethod, TPayment } from "@/types/TPayment";
import { MemberNet } from "@/domain/tripBalance";
import { clearsTrip } from "@/domain/clearsTrip";
import { getRecordPaymentView } from "@/domain/getRecordPaymentView";
import { Currency } from "@/types/TCreateTrip";
import {
  getPaymentFormSchema,
  PaymentFormValues,
} from "@/components/paymentSheet/paymentFormSchema";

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

  const { control, setValue, formState } = useForm<PaymentFormValues>({
    resolver: zodResolver(getPaymentFormSchema(currency.decimalDigits)),
    mode: "onChange",
    defaultValues: {
      amountInput: getRecordPaymentView({
        transfer,
        amountInput: "",
        currency,
      }).initialAmountInput,
      method: "cash",
      note: "",
      date: toDateId(new Date()),
      payeeId: transfer.to.id,
    },
  });
  // formState is a proxy: read these during render so the form subscribes
  const { isDirty, isValid } = formState;

  const amountInput = useWatch({ control, name: "amountInput" });
  const method = useWatch({ control, name: "method" });
  const note = useWatch({ control, name: "note" });
  const date = useWatch({ control, name: "date" });

  const edit = { shouldDirty: true, shouldValidate: true };
  const setAmountInput = (value: string) =>
    setValue("amountInput", value, edit);
  const setMethod = (value: PaymentMethod) => setValue("method", value, edit);
  const setNote = (value: string) => setValue("note", value, edit);
  const setDate = (value: string) => setValue("date", value, edit);

  // A second tap while the insert is pending would record the payment twice
  const isSavingRef = useRef(false);

  const view = getRecordPaymentView({ transfer, amountInput, currency });

  const save = async () => {
    if (isSavingRef.current || !(view.canSave && isValid)) return;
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
    isDirty,
    isValid,
    save,
  };
}
