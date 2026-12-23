import { PaymentMethod } from "@/types/TPayment";
import { parseAmountInput, roundToDecimals } from "@/utils/currency";
import { z } from "zod";

export function getPaymentFormSchema(decimalDigits: number) {
  return z.object({
    amountInput: z
      .string()
      .refine((s) => roundToDecimals(parseAmountInput(s), decimalDigits) > 0),
    method: z.custom<PaymentMethod>(),
    note: z.string(),
    date: z.string(),
    payeeId: z.string(),
  });
}

export type PaymentFormValues = z.infer<
  ReturnType<typeof getPaymentFormSchema>
>;
