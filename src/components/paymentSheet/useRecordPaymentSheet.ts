import { toDateId } from "@marceloterreiro/flash-calendar";
import * as Haptics from "expo-haptics";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { deletePayment, insertPayment, updatePayment } from "@/db/payments";
import { PaymentMethod, PaymentSheetMode, TPayment } from "@/types/TPayment";
import { MemberNet } from "@/domain/tripBalance";
import { clearsTrip } from "@/domain/clearsTrip";
import { pickDefaultPayee } from "@/domain/paymentEditMode";
import { getRecordPaymentView } from "@/domain/getRecordPaymentView";
import { Currency } from "@/types/TCreateTrip";
import {
  getPaymentFormSchema,
  PaymentFormValues,
} from "@/components/paymentSheet/paymentFormSchema";

// Local state, not a store: the sheet opens with a full pair and amount and
// drops everything on close (spec; ADR 0004 covers drafts that outlive a sheet)
export default function useRecordPaymentSheet(input: {
  mode: PaymentSheetMode;
  tripId: string;
  currency: Currency;
  /** Every member's net before this payment, for the clearing check */
  nets: MemberNet[];
  /** Route and free mode; edit mode closes without a toast */
  onSaved?: (payment: TPayment, result: { cleared: boolean }) => void;
  onClose: () => void;
}) {
  const { mode, tripId, currency, nets, onSaved, onClose } = input;

  const defaultPayeeId = (): string => {
    if (mode.kind === "edit") return mode.payee.id;
    if (mode.kind === "route") return mode.transfer.to.id;
    const picked = pickDefaultPayee(nets, mode.payees, mode.payer.id);
    return (picked ?? mode.payees[0]).id;
  };

  const { control, setValue, formState } = useForm<PaymentFormValues>({
    resolver: zodResolver(getPaymentFormSchema(currency.decimalDigits)),
    mode: "onChange",
    defaultValues: {
      amountInput: getRecordPaymentView({ mode, amountInput: "", currency })
        .initialAmountInput,
      method: mode.kind === "edit" ? mode.payment.method : "cash",
      note: mode.kind === "edit" ? (mode.payment.note ?? "") : "",
      date: mode.kind === "edit" ? mode.payment.date : toDateId(new Date()),
      payeeId: defaultPayeeId(),
    },
  });
  // formState is a proxy: read these during render so the form subscribes
  const { isDirty, isValid } = formState;

  const amountInput = useWatch({ control, name: "amountInput" });
  const method = useWatch({ control, name: "method" });
  const note = useWatch({ control, name: "note" });
  const date = useWatch({ control, name: "date" });
  const payeeId = useWatch({ control, name: "payeeId" });

  const edit = { shouldDirty: true, shouldValidate: true };
  const setAmountInput = (value: string) =>
    setValue("amountInput", value, edit);
  const setMethod = (value: PaymentMethod) => setValue("method", value, edit);
  const setNote = (value: string) => setValue("note", value, edit);
  const setDate = (value: string) => setValue("date", value, edit);
  const setPayeeId = (value: string) => setValue("payeeId", value, edit);

  // A second tap while the insert is pending would record the payment twice
  const isSavingRef = useRef(false);

  const view = getRecordPaymentView({
    mode,
    amountInput,
    currency,
    payeeId,
  });
  // An edit saves only a change; a route saves the prefilled transfer as is
  const canSave =
    view.canSave && (mode.kind === "edit" ? isValid && isDirty : true);

  const saveEdit = async (
    edited: Extract<PaymentSheetMode, { kind: "edit" }>,
  ) => {
    // not-found writes nothing: the payment is already gone, so just close
    await updatePayment(edited.payment.id, {
      amount: view.amount,
      method,
      note: note.trim() || null,
      date,
    });
    onClose();
  };

  // Route and free mode both insert a new payment; they differ only in who pays whom
  const saveNew = async (fromMemberId: string, toMemberId: string) => {
    // From the nets before the insert, so a live re-render can't change the answer
    const cleared = clearsTrip({
      nets,
      payment: {
        fromMemberId,
        toMemberId,
        amount: view.amount,
      },
      decimalDigits: currency.decimalDigits,
    });
    const payment = await insertPayment({
      tripId,
      fromMemberId,
      toMemberId,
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
    onSaved?.(payment, { cleared });
    onClose();
  };

  const save = async () => {
    if (isSavingRef.current || !(view.canSave && isValid)) return;
    if (mode.kind === "edit" && !isDirty) return;
    isSavingRef.current = true;
    try {
      if (mode.kind === "edit") await saveEdit(mode);
      else if (mode.kind === "free") await saveNew(mode.payer.id, payeeId);
      else await saveNew(mode.transfer.from.id, mode.transfer.to.id);
    } finally {
      isSavingRef.current = false;
    }
  };

  // Edit mode only: the payment leaves the trip
  const remove = async () => {
    if (isSavingRef.current || mode.kind !== "edit") return;
    isSavingRef.current = true;
    try {
      await deletePayment(mode.payment.id);
      onClose();
    } finally {
      isSavingRef.current = false;
    }
  };

  return {
    view,
    canSave,
    amountInput,
    setAmountInput,
    method,
    setMethod,
    note,
    setNote,
    date,
    setDate,
    payeeId,
    setPayeeId,
    isDirty,
    isValid,
    save,
    remove,
  };
}
