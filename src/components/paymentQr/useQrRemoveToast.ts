import { useEffect, useRef, useState } from "react";

import { setMemberPaymentQr } from "@/db/members";

const TOAST_MS = 5000;

type QrRemoveToast = { memberId: string; text: string; message: string };

export default function useQrRemoveToast() {
  const [toast, setToast] = useState<QrRemoveToast | null>(null);
  const toastRef = useRef<QrRemoveToast | null>(null);

  const setBoth = (next: QrRemoveToast | null) => {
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

  const show = (removed: QrRemoveToast) => setBoth(removed);

  const undo = () => {
    const taken = toastRef.current;
    if (!taken) return;
    setBoth(null);
    void setMemberPaymentQr({ id: taken.memberId, text: taken.text });
  };

  return { toast, show, undo };
}
