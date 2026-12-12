import {
  ChangeArrow,
  ChangeRowFrame,
  changeValueStyles,
} from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import { AmountChangeRowData } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { tabularNums } from "@/themes/typography";
import { Text } from "react-native";

// The typed amount before → after (or once, when it didn't move), and where a
// rate is involved a second line with it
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
      {row.rateLine && (
        // basis-full wraps the rate onto its own line under the values
        <Text
          accessibilityLabel={row.rateLine.accessibilityLabel}
          style={tabularNums}
          className="basis-full text-ink-500 text-caption"
        >
          {row.rateLine.text}
        </Text>
      )}
    </ChangeRowFrame>
  );
}
