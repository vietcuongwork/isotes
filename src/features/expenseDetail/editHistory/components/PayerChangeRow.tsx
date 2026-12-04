import Avatar from "@/components/Avatar";
import {
  ChangeArrow,
  ChangeRowFrame,
  changeValueStyles,
} from "@/features/expenseDetail/editHistory/components/BeforeAfterRow";
import {
  ChangeRow,
  PersonView,
} from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { Text, View } from "react-native";

function Payer(props: { person: PersonView; isBefore?: boolean }) {
  const { person, isBefore } = props;

  return (
    <View className="shrink flex-row items-center gap-space-2">
      {/* NOTE - no token for the 24pt avatar, falling back to h-[24px] w-[24px] */}
      <Avatar
        label={getInitial(person.name)}
        color={person.color}
        innerViewClassName="h-[24px] w-[24px]"
      />
      <Text
        style={isBefore ? changeValueStyles.before : changeValueStyles.after}
        className={cn(
          "shrink text-label",
          isBefore ? "text-ink-500" : "text-ink-900",
        )}
      >
        {person.name}
      </Text>
    </View>
  );
}

export default function PayerChangeRow(props: {
  row: Extract<ChangeRow, { kind: "paidBy" }>;
  isFirst: boolean;
}) {
  const { row, isFirst } = props;

  return (
    <ChangeRowFrame label="Paid by" isFirst={isFirst}>
      <Payer person={row.from} isBefore />
      <ChangeArrow />
      <Payer person={row.to} />
    </ChangeRowFrame>
  );
}
