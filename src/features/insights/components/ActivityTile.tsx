import {
  ActivityMore,
  ActivityRow,
} from "@/features/insights/helpers/buildActivityRows";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { formatDisplayAmount } from "@/utils/currency";
import { ChevronDown, ChevronRight, Shapes } from "lucide-react-native";
import { ReactNode, useState } from "react";
import { Pressable, Text, View } from "react-native";

interface ActivityTileProps {
  total: number;
  rows: ActivityRow[];
  more: ActivityMore | null;
  currency: Currency;
  onActivityPress: (activityId: string) => void;
}

function RowColumns(props: {
  swatch: ReactNode;
  name: string;
  percent: number;
  amountText: string;
  icon?: ReactNode;
}) {
  const { swatch, name, percent, amountText, icon } = props;
  return (
    <>
      {swatch}
      {icon}
      <Text
        numberOfLines={1}
        className="min-w-0 flex-1 text-ink-900 text-label"
      >
        {name}
      </Text>
      <Text
        style={tabularNums}
        className="w-[36px] text-right text-ink-500 text-label"
      >
        {`${percent}%`}
      </Text>
      <Text
        numberOfLines={1}
        style={tabularNums}
        className="w-[64px] text-right text-ink-900 text-label"
      >
        {amountText}
      </Text>
    </>
  );
}

function Swatch(props: { color: string }) {
  const { color } = props;
  return (
    <View
      className="h-[12px] w-[12px] rounded-sm border border-ink-200"
      style={{ backgroundColor: color }}
    />
  );
}

function ActivityRowView(props: {
  row: ActivityRow;
  currency: Currency;
  onPress: () => void;
}) {
  const { row, currency, onPress } = props;
  const { activity, percent, fill } = row;
  const amountText = formatDisplayAmount(
    row.amount,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${activity.label}, ${percent}%, ${amountText}`}
      accessibilityHint={`Shows ${activity.label} expenses`}
      onPress={onPress}
      className="h-[44px] flex-row items-center gap-space-3"
    >
      <RowColumns
        swatch={<Swatch color={colors.ink[fill]} />}
        icon={<activity.Icon size={20} color={colors.ink[500]} />}
        name={activity.label}
        percent={percent}
        amountText={amountText}
      />
      <View className="-ml-space-1">
        <ChevronRight size={20} color={colors.ink[500]} />
      </View>
    </Pressable>
  );
}

export default function ActivityTile(props: ActivityTileProps) {
  const { total, rows, more, currency, onActivityPress } = props;
  const [expanded, setExpanded] = useState(false);
  const moreAmountText = more
    ? formatDisplayAmount(more.amount, currency.symbol, currency.decimalDigits)
    : "";
  const segments = [
    ...rows.map((row) => ({
      key: row.activity.id,
      percent: row.percent,
      color: colors.ink[row.fill],
    })),
    ...(more
      ? [{ key: "more", percent: more.percent, color: colors.ink[100] }]
      : []),
  ].filter((segment) => segment.percent > 0);

  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <View className="flex-row items-center justify-between">
        <Text className="text-ink-500 text-micro">By activity</Text>
        <Text style={tabularNums} className="text-ink-900 text-amount">
          {formatDisplayAmount(total, currency.symbol, currency.decimalDigits)}
        </Text>
      </View>

      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        className="h-[16px] flex-row gap-[2px] overflow-hidden rounded-sm"
      >
        {segments.map((segment) => (
          <View
            key={segment.key}
            style={{ flex: segment.percent, backgroundColor: segment.color }}
          />
        ))}
      </View>

      <View>
        {rows.map((row) => (
          <ActivityRowView
            key={row.activity.id}
            row={row}
            currency={currency}
            onPress={() => onActivityPress(row.activity.id)}
          />
        ))}
        {more && (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`${more.count} more, ${more.percent}%, ${moreAmountText}`}
              onPress={() => setExpanded((open) => !open)}
              className="h-[44px] flex-row items-center gap-space-3"
            >
              <RowColumns
                swatch={<Swatch color={colors.ink[100]} />}
                icon={<Shapes size={20} color={colors.ink[500]} />}
                name={`${more.count} more`}
                percent={more.percent}
                amountText={moreAmountText}
              />
              <View
                style={{
                  transform: [{ rotate: expanded ? "180deg" : "0deg" }],
                }}
              >
                <ChevronDown size={16} color={colors.ink[500]} />
              </View>
            </Pressable>
            {expanded &&
              more.rows.map((row) => (
                <ActivityRowView
                  key={row.activity.id}
                  row={row}
                  currency={currency}
                  onPress={() => onActivityPress(row.activity.id)}
                />
              ))}
          </>
        )}
      </View>
    </View>
  );
}
