import {
  ChangeRowFrame,
  changeValueStyles,
} from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import { ChangeRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { Text } from "react-native";

export default function PeopleChangeRow(props: {
  row: Extract<ChangeRow, { kind: "people" }>;
  isFirst: boolean;
}) {
  const { row, isFirst } = props;

  return (
    <ChangeRowFrame label="People" isFirst={isFirst}>
      <Text
        accessibilityLabel={row.accessibilityLabel}
        style={changeValueStyles.after}
        className="shrink text-ink-900 text-label"
      >
        {row.text}
      </Text>
    </ChangeRowFrame>
  );
}
