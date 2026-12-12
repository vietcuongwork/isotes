import { colors } from "@/themes/color";
import { fontFamily, tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

export type PositionTone = "get" | "owe" | "neutral";

const TONES: Record<
  PositionTone,
  { fill: string; text: string; color: string }
> = {
  get: { fill: "bg-get-100", text: "text-get-600", color: colors.get[600] },
  owe: { fill: "bg-owe-100", text: "text-owe-600", color: colors.owe[600] },
  neutral: { fill: "bg-ink-100", text: "text-ink-700", color: colors.ink[700] },
};

// One sentence with its amount in semibold, led by an icon the caller picks
export default function PositionLine(props: {
  tone: PositionTone;
  Icon: LucideIcon;
  text: string;
  // Shown in bold after `text`; leave out when there is none
  amount?: string;
}) {
  const { tone, Icon, text, amount } = props;
  const classes = TONES[tone];

  return (
    <View
      accessible
      accessibilityLabel={[text, amount].filter(Boolean).join(" ")}
      // NOTE - no token for the 48pt height, falling back to min-h-[48px]
      className={cn(
        "min-h-[48px] flex-row items-center gap-space-2 rounded-md px-space-4 py-space-3",
        classes.fill,
      )}
    >
      <Icon size={20} strokeWidth={1.75} color={classes.color} />
      {/* NOTE - no token for 14/20 regular and 600: label with the family in style */}
      <Text
        style={styles.text}
        className={cn("shrink text-label", classes.text)}
      >
        {text}
        {amount ? <Text style={styles.amount}>{` ${amount}`}</Text> : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fontFamily["outfit-regular"] },
  amount: { fontFamily: fontFamily["outfit-semibold"], ...tabularNums },
});
