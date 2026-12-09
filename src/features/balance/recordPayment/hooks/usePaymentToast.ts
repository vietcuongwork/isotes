import { deletePayment } from "@/db/payments";
import { TPayment } from "@/types/TPayment";
import { useEffect, useRef, useState } from "react";

const TOAST_MS = 5000; // People's 5 second Undo (A2)

type PaymentToast = { payment: TPayment; message: string };

// Local to Balance: the toast leaves with the screen, so no store (ADR 0004)
export default function usePaymentToast() {
  const [toast, setToast] = useState<PaymentToast | null>(null);
  // Mirrors toast, so a second Undo tap before the next render reads null
  const toastRef = useRef<PaymentToast | null>(null);

  const setBoth = (next: PaymentToast | null) => {
    toastRef.current = next;
    setToast(next);
  };

  // 5 seconds from each save; a new save restarts it, unmount clears it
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
    // not-found means the row is already gone, which is what Undo wants
    void deletePayment(taken.payment.id);
  };

  return { toast, show, undo };
}
