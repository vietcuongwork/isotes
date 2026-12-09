import { getPaymentFormSchema } from "@/components/paymentSheet/paymentFormSchema";

const base = { method: "cash", note: "", date: "2026-12-09", payeeId: "p1" };
const valid = (amountInput: string, decimalDigits: number) =>
  getPaymentFormSchema(decimalDigits).safeParse({ ...base, amountInput })
    .success;

describe("getPaymentFormSchema amount", () => {
  it("rejects an empty amount", () => {
    expect(valid("", 0)).toBe(false);
  });

  it("rejects zero", () => {
    expect(valid("0", 0)).toBe(false);
  });

  it("accepts a grouped amount", () => {
    expect(valid("1,200", 0)).toBe(true);
  });

  it("rejects 0.4 for a currency with no decimals", () => {
    expect(valid("0.4", 0)).toBe(false);
  });

  it("accepts 0.4 for a currency with 2 decimals", () => {
    expect(valid("0.4", 2)).toBe(true);
  });
});
