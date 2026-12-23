import { Expense } from "@/types/TExpense";

export function getExpenseTitle(
  expense: Pick<Expense, "description" | "activity">,
): string {
  return expense.description || expense.activity.label;
}
