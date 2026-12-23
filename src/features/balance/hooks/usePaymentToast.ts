import { deletePayment } from "@/db/payments";
import { TPayment } from "@/types/TPayment";
import { useEffect, useRef, useState } from "react";

const TOAST_MS = 5000;

type PaymentToast = { payment: TPayment; message: string };

export default function usePaymentToast() {
  const [toast, setToast] = useState<PaymentToast | null>(null);
  const toastRef = useRef<PaymentToast | null>(null);

  const setBoth = (next: PaymentToast | null) => {
    toastRef.current = next;
    setToast(next);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      toastRef.current = null;
      setToast(null);
    }, TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const show = (payment: TPayment, message: string) =>
    setBoth({ payment, message });

  const undo = () => {
    const taken = toastRef.current;
    if (!taken) return;
    setBoth(null);
    void deletePayment(taken.payment.id);
  };

  return { toast, show, undo };
}
