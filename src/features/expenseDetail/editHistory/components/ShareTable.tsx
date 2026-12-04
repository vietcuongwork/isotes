import Avatar from "@/components/Avatar";
import { ShareRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { fontFamily, tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { StyleSheet, Text, View } from "react-native";

const BADGE_LABELS = { joined: "Joined", left: "Left" };

const TONE_CLASSES = { get: "text-get-600", owe: "text-owe-600" };

function ShareTableRow(props: { row: ShareRow; isFirst: boolean }) {
  const { row, isFirst } = props;

  return (
    <View
      accessible
      accessibilityLabel={row.accessibilityLabel}
      // NOTE - no token for the 56pt row height, falling back to min-h-[56px]
      className={cn(
        "min-h-[56px] flex-row items-center gap-space-3",
        !isFirst && "border-t border-ink-100",
      )}
    >
      {/* NOTE - no token for the 24pt avatar, falling back to h-[24px] w-[24px] */}
      <Avatar
        label={getInitial(row.person.name)}
        color={row.person.color}
        innerViewClassName="h-[24px] w-[24px]"
      />
      <View className="min-w-0 flex-1">
        {/* Name, share count and badge */}
        <View className="flex-row flex-wrap items-center gap-space-2">
          {/* NOTE - no token for 14/20 at 600: label with the semibold family in style */}
          <Text
            style={row.isYou ? styles.you : undefined}
            className="shrink text-ink-900 text-label"
          >
            {row.person.name}
            {row.sharesSuffix && (
              <Text className="text-ink-500"> {row.sharesSuffix}</Text>
            )}
          </Text>
          {row.badge && (
            // NOTE - no token for the 20pt badge height, falling back to h-[20px]
            <View className="h-[20px] justify-center rounded-sm bg-ink-100 px-space-2">
              <Text className="text-ink-700 text-micro">
                {BADGE_LABELS[row.badge]}
              </Text>
            </View>
          )}
        </View>
        <Text style={tabularNums} className="text-ink-500 text-caption">
          {row.from} → {row.to}
        </Text>
      </View>
      <Text
        style={tabularNums}
        className={cn(
          "text-label",
          row.tone ? TONE_CLASSES[row.tone] : "text-ink-700",
        )}
      >
        {row.delta}
      </Text>
    </View>
  );
}

// Every person's share before and after one save
export default function ShareTable(props: { rows: ShareRow[] }) {
  const { rows } = props;

  return (
    <View className="rounded-md bg-card px-space-3">
      {rows.map((row, i) => (
        <ShareTableRow key={row.person.id} row={row} isFirst={i === 0} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  you: { fontFamily: fontFamily["outfit-semibold"] },
});
