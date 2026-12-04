import CreatedRow from "@/features/expenseDetail/editHistory/components/CreatedRow";
import SaveBlock from "@/features/expenseDetail/editHistory/components/SaveBlock";
import { HistoryRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { useState } from "react";
import { View } from "react-native";

export default function HistoryList(props: { rows: HistoryRow[] }) {
  const { rows } = props;
  // One save open at a time
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <View className="gap-space-2">
      {rows.map((row) =>
        row.kind === "save" ? (
          <SaveBlock
            key={row.id}
            row={row}
            isOpen={row.id === openId}
            onToggle={() => setOpenId(row.id === openId ? null : row.id)}
          />
        ) : (
          <CreatedRow key="created" row={row} />
        ),
      )}
    </View>
  );
}
