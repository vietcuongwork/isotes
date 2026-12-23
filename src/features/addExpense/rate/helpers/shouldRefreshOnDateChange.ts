import { RateSource } from "@/types/TExpense";

export function shouldRefreshOnDateChange(params: {
  isEditing: boolean;
  hasPaidCurrency: boolean;
  rateSource: RateSource;
}): boolean {
  const { isEditing, hasPaidCurrency, rateSource } = params;
  return !isEditing && hasPaidCurrency && rateSource.kind !== "typed";
}
