import { PaymentMethod } from "@/types/TPayment";

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "bank", label: "Bank" },
  { id: "other", label: "Other" },
];

export function paymentMethodLabel(id: PaymentMethod): string {
  return PAYMENT_METHODS.find((method) => method.id === id)?.label ?? id;
}
