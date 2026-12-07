import { RateSource } from "@/types/TExpense";

// A date change on Add looks the rate up again, unless the user typed it.
// Edit never fetches on its own (spec, "Where the starting rate comes from").
export function shouldRefreshOnDateChange(params: {
  isEditing: boolean;
  hasPaidCurrency: boolean;
  rateSource: RateSource;
}): boolean {
  const { isEditing, hasPaidCurrency, rateSource } = params;
  return !isEditing && hasPaidCurrency && rateSource.kind !== "typed";
}
