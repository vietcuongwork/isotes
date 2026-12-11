import { useRef, useState } from "react";

import { qrCopy } from "@/components/paymentQr/helpers/qrCopy";
import { readQrFromPhoto } from "@/components/paymentQr/helpers/readQrFromPhoto";
import { ScanResult } from "@/components/paymentQr/helpers/scanResult";
import useQrRemoveToast from "@/components/paymentQr/useQrRemoveToast";
import { setMemberPaymentQr } from "@/db/members";
import { Member } from "@/types/TExpense";

type Step =
  | { kind: "idle" }
  | { kind: "view"; member: Member }
  | {
      kind: "preview";
      member: Member;
      result: ScanResult;
      mode: "add" | "replace";
    };

// One per screen, not per row: the sheets sit at screen level
export default function usePaymentQrFlow() {
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [visible, setVisible] = useState(false);
  // run once the open sheet has gone, so the picker never presents over it
  const afterCloseRef = useRef<(() => void) | null>(null);
  const removeToast = useQrRemoveToast();

  const pick = async (member: Member, mode: "add" | "replace") => {
    const result = await readQrFromPhoto();
    if (result.kind === "cancelled") return; // nothing changes (spec)
    setStep({ kind: "preview", member, result, mode });
    setVisible(true);
  };
  const closeThen = (next: (() => void) | null) => {
    afterCloseRef.current = next;
    setVisible(false);
  };
  const handleAfterClose = () => {
    const next = afterCloseRef.current;
    afterCloseRef.current = null;
    setStep({ kind: "idle" });
    next?.();
  };

  return {
    step,
    visible,
    add: (member: Member) => void pick(member, "add"),
    open: (member: Member) => {
      setStep({ kind: "view", member });
      setVisible(true);
    },
    replace: () => {
      if (step.kind !== "view") return;
      const { member } = step;
      closeThen(() => void pick(member, "replace"));
    },
    remove: async () => {
      if (step.kind !== "view" || step.member.paymentQr === null) return;
      const { id, paymentQr } = step.member;
      const message = qrCopy(step.member).removed;
      closeThen(null);
      await setMemberPaymentQr({ id, text: null });
      removeToast.show({ memberId: id, text: paymentQr, message });
    },
    toast: removeToast.toast,
    undo: removeToast.undo,
    chooseAnother: () => {
      if (step.kind !== "preview") return;
      const { member, mode } = step;
      closeThen(() => void pick(member, mode));
    },
    save: async () => {
      if (step.kind !== "preview" || step.result.kind !== "found") return;
      await setMemberPaymentQr({ id: step.member.id, text: step.result.text });
      closeThen(null); // no success toast (DESIGN.md Save feedback)
    },
    close: () => closeThen(null),
    handleAfterClose,
  };
}
