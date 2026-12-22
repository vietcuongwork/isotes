import {
  ChangeArrow,
  ChangeRowFrame,
  changeValueStyles,
} from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import { AmountChangeRowData } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { tabularNums } from "@/themes/typography";
import { Text } from "react-native";

export default function AmountChangeRow(props: {
  row: AmountChangeRowData;
  isFirst: boolean;
}) {
  const { row, isFirst } = props;

  return (
    <ChangeRowFrame label="Amount" isFirst={isFirst}>
      {row.from !== "" && (
        <>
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
