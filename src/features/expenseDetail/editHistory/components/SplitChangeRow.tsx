import BeforeAfterRow from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import { ChangeRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";

export default function SplitChangeRow(props: {
  row: Extract<ChangeRow, { kind: "split" }>;
  isFirst: boolean;
}) {
  const { row, isFirst } = props;

  return (
    <BeforeAfterRow
      label="Split"
      from={row.from}
      to={row.to}
      fromLabel={row.from}
      toLabel={row.to}
      isFirst={isFirst}
    />
  );
}
