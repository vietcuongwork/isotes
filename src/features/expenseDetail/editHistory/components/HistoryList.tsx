import CreatedRow from "@/features/expenseDetail/editHistory/components/CreatedRow";
import SaveBlock from "@/features/expenseDetail/editHistory/components/SaveBlock";
import { HistoryRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { View } from "react-native";

export default function HistoryList(props: { rows: HistoryRow[] }) {
  const { rows } = props;

  return (
    <View className="gap-space-2">
      {rows.map((row) =>
        row.kind === "save" ? (
          <SaveBlock key={row.id} row={row} />
        ) : (
          <CreatedRow key="created" row={row} />
        ),
      )}
    </View>
  );
}
