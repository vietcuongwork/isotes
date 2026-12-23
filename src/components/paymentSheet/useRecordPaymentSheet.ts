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

export default function useRecordPaymentSheet(input: {
  mode: PaymentSheetMode;
  tripId: string;
  currency: Currency;
  nets: MemberNet[];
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

  const isSavingRef = useRef(false);

  const view = getRecordPaymentView({
    mode,
    amountInput,
    currency,
    payeeId,
  });
  const canSave = view.canSave && isValid && (mode.kind !== "edit" || isDirty);

  const saveEdit = async (
    edited: Extract<PaymentSheetMode, { kind: "edit" }>,
  ) => {
    await updatePayment(edited.payment.id, {
      amount: view.amount,
      method,
      note: note.trim() || null,
      date,
    });
    onClose();
  };

  const saveNew = async (fromMemberId: string, toMemberId: string) => {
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
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
    }
    onSaved?.(payment, { cleared });
    onClose();
  };

  const save = async () => {
    if (isSavingRef.current || !canSave) return;
    isSavingRef.current = true;
    try {
      if (mode.kind === "edit") await saveEdit(mode);
      else if (mode.kind === "free") await saveNew(mode.payer.id, payeeId);
      else await saveNew(mode.transfer.from.id, mode.transfer.to.id);
    } finally {
      isSavingRef.current = false;
    }
  };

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
    save,
    remove,
  };
}
