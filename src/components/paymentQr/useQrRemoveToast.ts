import { useEffect, useRef, useState } from "react";

import { setMemberPaymentQr } from "@/db/members";

const TOAST_MS = 5000; // People's 5 second Undo

type QrRemoveToast = { memberId: string; text: string; message: string };

// Shaped like Balance's usePaymentToast, which a component can't import
export default function useQrRemoveToast() {
  const [toast, setToast] = useState<QrRemoveToast | null>(null);
  // Mirrors toast, so a second Undo tap before the next render reads null
  const toastRef = useRef<QrRemoveToast | null>(null);

  const setBoth = (next: QrRemoveToast | null) => {
    toastRef.current = next;
    setToast(next);
  };

  // 5 seconds from each removal; a new one restarts it, unmount clears it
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
    // not-found means the member is gone, so there is nothing to put back
    void setMemberPaymentQr({ id: taken.memberId, text: taken.text });
  };

  return { toast, show, undo };
}
