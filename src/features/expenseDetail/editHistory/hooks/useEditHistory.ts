import { getRevisionsByExpenseId } from "@/db/expenseRevisions";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { transformExpenseRevisionRow } from "@/domain/transforms";
import { getSaveRows } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { getEditedCountLabel } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useCalendars } from "expo-localization";

export default function useEditHistory(input: {
  expense: Expense;
  members: Member[];
  currency: Currency;
}) {
  const { expense, members, currency } = input;
  const { data } = useLiveQuery(getRevisionsByExpenseId(expense.id), [
    expense.id,
  ]);
  const uses24h = useCalendars()[0]?.uses24hourClock ?? true;

  const revisions = data
    .map(transformExpenseRevisionRow)
    .filter((revision) => revision !== null);
  const countLabel = getEditedCountLabel(revisions.length).toLowerCase();

  return {
    // False until the query answers: the link only shows for an expense with a revision
    isReady: revisions.length > 0,
    subtitle: `${getExpenseTitle(expense)} · ${countLabel}`,
    rows: getSaveRows({ revisions, expense, members, currency, uses24h }),
  };
}
