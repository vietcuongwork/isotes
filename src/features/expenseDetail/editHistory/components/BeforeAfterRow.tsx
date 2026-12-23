import { TextChangeRow } from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { colors } from "@/themes/color";
import { fontFamily, tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { ArrowRight } from "lucide-react-native";
import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

interface ChangeRowFrameProps {
  label: string;
  isFirst: boolean;
  children: ReactNode;
}

type BeforeAfterRowProps = Pick<
  TextChangeRow,
  "from" | "to" | "fromLabel" | "toLabel"
> & {
  label: string;
  isFirst: boolean;
  tabular?: boolean;
};

export function ChangeRowFrame(props: ChangeRowFrameProps) {
  const { label, isFirst, children } = props;

  return (
    <View
      className={cn(
        "min-h-[44px] flex-row items-center gap-space-2",
        !isFirst && "border-t border-ink-100",
      )}
    >
      <Text style={styles.label} className="w-[72px] text-ink-500 text-caption">
        {label}
      </Text>
      <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-space-2 py-space-1">
        {children}
      </View>
    </View>
  );
}

export function ChangeArrow() {
  return (
    <View accessible accessibilityLabel="changed to">
      <ArrowRight size={16} strokeWidth={1.75} color={colors.ink[500]} />
    </View>
  );
}

export default function BeforeAfterRow(props: BeforeAfterRowProps) {
  const { label, from, to, fromLabel, toLabel, isFirst, tabular } = props;
  const numbers = tabular ? tabularNums : undefined;

  return (
    <ChangeRowFrame label={label} isFirst={isFirst}>
      <Text
        accessibilityLabel={fromLabel}
        style={[changeValueStyles.before, numbers]}
        className="shrink text-ink-500 text-label"
      >
        {from}
      </Text>
      <ChangeArrow />
      <Text
        accessibilityLabel={toLabel}
        style={[changeValueStyles.after, numbers]}
        className="shrink text-ink-900 text-label"
      >
        {to}
      </Text>
    </ChangeRowFrame>
  );
}

export const changeValueStyles = StyleSheet.create({
  before: {
    fontFamily: fontFamily["outfit-regular"],
    textDecorationLine: "line-through",
    textDecorationColor: colors.ink[300],
  },
  after: { fontFamily: fontFamily["outfit-regular"] },
});

const styles = StyleSheet.create({
  label: { fontFamily: fontFamily["outfit-medium"] },
});
