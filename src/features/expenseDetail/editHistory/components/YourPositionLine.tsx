import { PositionLine } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { colors } from "@/themes/color";
import { fontFamily, tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { TrendingDown, TrendingUp } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

const TONES = {
  get: {
    fill: "bg-get-100",
    text: "text-get-600",
    color: colors.get[600],
    Icon: TrendingDown,
  },
  owe: {
    fill: "bg-owe-100",
    text: "text-owe-600",
    color: colors.owe[600],
    Icon: TrendingUp,
  },
};

export default function YourPositionLine(props: { line: PositionLine }) {
  const { line } = props;
  const tone = TONES[line.tone];
  // The amount ends the sentence; "even" has none
  const lead = line.text.slice(0, line.text.length - line.amount.length);

  return (
    <View
      accessible
      accessibilityLabel={line.text}
      // NOTE - no token for the 48pt height, falling back to min-h-[48px]
      className={cn(
        "min-h-[48px] flex-row items-center gap-space-2 rounded-md px-space-4 py-space-3",
        tone.fill,
      )}
    >
      <tone.Icon size={20} strokeWidth={1.75} color={tone.color} />
      {/* NOTE - no token for 14/20 regular and 600: label with the family in style */}
      <Text style={styles.lead} className={cn("shrink text-label", tone.text)}>
        {lead}
        <Text style={styles.amount}>{line.amount}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { fontFamily: fontFamily["outfit-regular"] },
  amount: { fontFamily: fontFamily["outfit-semibold"], ...tabularNums },
});
