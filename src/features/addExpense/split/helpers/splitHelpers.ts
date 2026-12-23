import { floorToTrip } from "@/domain/currencyLens";
import {
  Member,
  PersistedSplitRow,
  SplitMethod,
  SplitSelection,
} from "@/types/TExpense";
import {
  floorToDecimals,
  parseAmountInput,
  roundToDecimals,
} from "@/utils/currency";

export type SplitRow = { memberId: string; individualAmount: number };

export function getAmountsRemainder(
  members: Member[],
  splitAmounts: Record<string, string>,
  selectedMemberIds: string[],
  totalAmount: number,
  decimalDigits: number,
): { remainder: number; autoMembers: Member[] } {
  const selected = members.filter((member) =>
    selectedMemberIds.includes(member.id),
  );
  const explicitSum = selected.reduce((sum, member) => {
    const entered = splitAmounts[member.id];
    return entered === undefined ? sum : sum + parseAmountInput(entered);
  }, 0);
  const autoMembers = selected.filter(
    (member) => splitAmounts[member.id] === undefined,
  );

  return {
    remainder: roundToDecimals(totalAmount - explicitSum, decimalDigits),
    autoMembers,
  };
}

export function getRoundingRemainder(
  members: Member[],
  splitMethod: "equally" | "shares",
  totalAmount: number,
  decimalDigits: number,
  selection: SplitSelection,
  paidByMemberId: string,
): { absorberId: string; baseAmount: number; remainder: number } {
  const rows = computeSplitRows(
    members,
    splitMethod,
    totalAmount,
    decimalDigits,
    selection,
    paidByMemberId,
  );
  const { remainder, absorberId } = distributeRemainderToPayer(
    rows,
    totalAmount,
    paidByMemberId,
    decimalDigits,
  );
  const baseAmount =
    rows.find((row) => row.memberId === absorberId)?.individualAmount ?? 0;
  return { absorberId, baseAmount, remainder };
}

export function getEffectiveSplitAmounts(
  members: Member[],
  splitAmounts: Record<string, string>,
  selectedMemberIds: string[],
  totalAmount: number,
  decimalDigits: number,
  paidByMemberId: string,
): Record<string, string> {
  const { remainder, autoMembers } = getAmountsRemainder(
    members,
    splitAmounts,
    selectedMemberIds,
    totalAmount,
    decimalDigits,
  );
  const deselectedEntries = members
    .filter((member) => !selectedMemberIds.includes(member.id))
    .map((member): [string, string] => [member.id, ""]);
  const explicitEntries = members
    .filter(
      (member) =>
        selectedMemberIds.includes(member.id) &&
        splitAmounts[member.id] !== undefined,
    )
    .map((member): [string, string] => [member.id, splitAmounts[member.id]]);

  if (autoMembers.length === 0) {
    return Object.fromEntries([...deselectedEntries, ...explicitEntries]);
  }

  const distributable = Math.max(remainder, 0);
  const baseRows = autoMembers.map((member) => ({
    memberId: member.id,
    individualAmount: floorToDecimals(
      distributable / autoMembers.length,
      decimalDigits,
    ),
  }));
  const resolvedAutoRows = distributeRemainderToPayer(
    baseRows,
    distributable,
    paidByMemberId,
    decimalDigits,
  ).rows;

  return Object.fromEntries([
    ...deselectedEntries,
    ...explicitEntries,
    ...resolvedAutoRows.map((row): [string, string] => [
      row.memberId,
      row.individualAmount.toFixed(decimalDigits),
    ]),
  ]);
}

function computeSplitRows(
  members: Member[],
  splitMethod: SplitMethod,
  totalAmount: number,
  decimalDigits: number,
  selection: SplitSelection,
  paidByMemberId: string,
): (SplitRow & { shares: number | null })[] {
  if (splitMethod === "amounts") {
    const effectiveAmounts = getEffectiveSplitAmounts(
      members,
      selection.splitAmounts,
      selection.selectedMemberIds,
      totalAmount,
      decimalDigits,
      paidByMemberId,
    );
    return members
      .filter((member) => selection.selectedMemberIds.includes(member.id))
      .map((member) => ({
        memberId: member.id,
        individualAmount: parseAmountInput(effectiveAmounts[member.id] ?? "0"),
        shares: null,
      }));
  }

  if (splitMethod === "shares") {
    const participants = members.filter(
      (member) =>
        selection.selectedMemberIds.includes(member.id) &&
        (selection.splitShares[member.id] ?? 0) > 0,
    );
    const totalShares = participants.reduce(
      (sum, member) => sum + (selection.splitShares[member.id] ?? 0),
      0,
    );
    return participants.map((member) => {
      const memberShares = selection.splitShares[member.id] ?? 0;
      return {
        memberId: member.id,
        individualAmount: floorToDecimals(
          (totalAmount * memberShares) / (totalShares || 1),
          decimalDigits,
        ),
        shares: memberShares,
      };
    });
  }

  const participants = members.filter((member) =>
    selection.selectedMemberIds.includes(member.id),
  );
  const perPerson = floorToDecimals(
    totalAmount / (participants.length || 1),
    decimalDigits,
  );
  return participants.map((member) => ({
    memberId: member.id,
    individualAmount: perPerson,
    shares: null,
  }));
}

function distributeRemainderToPayer<T extends SplitRow>(
  rows: T[],
  totalAmount: number,
  paidByMemberId: string,
  decimalDigits: number,
): {
  rows: T[];
  remainder: number;
  absorberId: string;
  absorberFinal: number;
  wouldGoNegative: boolean;
} {
  if (rows.length === 0) {
    return {
      rows,
      remainder: totalAmount,
      absorberId: "",
      absorberFinal: 0,
      wouldGoNegative: false,
    };
  }

  const assignedTotal = rows.reduce(
    (sum, row) => sum + row.individualAmount,
    0,
  );
  const remainder = roundToDecimals(totalAmount - assignedTotal, decimalDigits);
  const absorberIndex = rows.findIndex(
    (row) => row.memberId === paidByMemberId,
  );
  const index = absorberIndex === -1 ? 0 : absorberIndex;
  const absorberFinal = roundToDecimals(
    rows[index].individualAmount + remainder,
    decimalDigits,
  );

  return {
    rows:
      remainder === 0
        ? rows
        : rows.map((row, i) =>
            i === index ? { ...row, individualAmount: absorberFinal } : row,
          ),
    remainder,
    absorberId: rows[index].memberId,
    absorberFinal,
    wouldGoNegative: absorberFinal < 0,
  };
}

export function convertSplitAmounts({
  paidRows,
  rate,
  convertedTotal,
  paidByMemberId,
  tripDecimals,
}: {
  paidRows: PersistedSplitRow[];
  rate: number;
  convertedTotal: number;
  paidByMemberId: string;
  tripDecimals: number;
}): PersistedSplitRow[] {
  const rows = paidRows.map((row) => ({
    ...row,
    individualAmount: floorToTrip(row.individualAmount, rate, tripDecimals),
    paidIndividualAmount: row.individualAmount,
  }));
  return distributeRemainderToPayer(
    rows,
    convertedTotal,
    paidByMemberId,
    tripDecimals,
  ).rows;
}

export function resolveSplitAmounts(
  members: Member[],
  splitMethod: SplitMethod,
  totalAmount: number,
  decimalDigits: number,
  selection: SplitSelection,
  paidByMemberId: string,
): PersistedSplitRow[] {
  const rows = computeSplitRows(
    members,
    splitMethod,
    totalAmount,
    decimalDigits,
    selection,
    paidByMemberId,
  );
  if (splitMethod === "amounts") return rows;
  return distributeRemainderToPayer(
    rows,
    totalAmount,
    paidByMemberId,
    decimalDigits,
  ).rows;
}
