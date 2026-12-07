import {
  ChangeArrow,
  ChangeRowFrame,
  changeValueStyles,
} from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import { AmountChangeRowData } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { tabularNums } from "@/themes/typography";
import { Text } from "react-native";

// The total before → after (or once, when it didn't move), and under a
// currency lens a second line saying what moved
export default function AmountChangeRow(props: {
  row: AmountChangeRowData;
  isFirst: boolean;
}) {
  const { row, isFirst } = props;

  return (
    <ChangeRowFrame label="Amount" isFirst={isFirst}>
      {row.from !== "" && (
        <>
          {/* NOTE - no token for 14/20 regular: label with the regular family in style */}
          <Text
            accessibilityLabel={row.fromLabel}
            style={[changeValueStyles.before, tabularNums]}
            className="shrink text-ink-500 text-label"
          >
            {row.from}
          </Text>
          <ChangeArrow />
        </>
      )}
      <Text
        accessibilityLabel={row.toLabel}
        style={[changeValueStyles.after, tabularNums]}
        className="shrink text-ink-900 text-label"
      >
        {row.to}
      </Text>
      {row.cause && (
        // basis-full wraps the cause onto its own line under the values
        <Text
          style={tabularNums}
          className="basis-full text-ink-500 text-caption"
        >
          {row.cause}
        </Text>
      )}
    </ChangeRowFrame>
  );
}
