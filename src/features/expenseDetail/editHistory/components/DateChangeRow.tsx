import BeforeAfterRow from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import { TextChangeRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";

export default function DateChangeRow(props: {
  row: TextChangeRow;
  isFirst: boolean;
}) {
  const { row, isFirst } = props;

  return (
    <BeforeAfterRow
      label="Date"
      from={row.from}
      to={row.to}
      fromLabel={row.fromLabel}
      toLabel={row.toLabel}
      isFirst={isFirst}
    />
  );
}
