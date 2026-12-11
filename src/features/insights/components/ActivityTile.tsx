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
      {/* NOTE - no token for the 36 percent column, falling back to w-[36px] */}
      <Text
        style={tabularNums}
        className="w-[36px] text-right text-ink-500 text-label"
      >
        {`${percent}%`}
      </Text>
      {/* NOTE - no token for the 64 amount column, falling back to w-[64px] */}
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
    // NOTE - no token for the 12 swatch, falling back to h-[12px] w-[12px]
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
      // NOTE - no token for the 44 row height, falling back to h-[44px]
      className="h-[44px] flex-row items-center gap-space-3"
    >
      <RowColumns
        swatch={<Swatch color={colors.ink[fill]} />}
        icon={<activity.Icon size={20} color={colors.ink[500]} />}
        name={activity.label}
        percent={percent}
        amountText={amountText}
      />
      {/* 12 gap + 20 chevron − 4 = the 28 "n more" takes, so the amounts line up */}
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
      {/* Tile header */}
      <View className="flex-row items-center justify-between">
        <Text className="text-ink-500 text-micro">By activity</Text>
        <Text style={tabularNums} className="text-ink-900 text-amount">
          {formatDisplayAmount(total, currency.symbol, currency.decimalDigits)}
        </Text>
      </View>

      {/* Stacked bar; the rows below say the same thing to VoiceOver */}
      {/* NOTE - no token for the 16 bar height or the 2 segment gap, falling back to h-[16px] gap-[2px] */}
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
              // NOTE - no token for the 44 row height, falling back to h-[44px]
              className="h-[44px] flex-row items-center gap-space-3"
            >
              <RowColumns
                swatch={<Swatch color={colors.ink[100]} />}
                // Shapes, the `other` activity's icon (decision 8)
                icon={<Shapes size={20} color={colors.ink[500]} />}
                name={`${more.count} more`}
                percent={more.percent}
                amountText={moreAmountText}
              />
              {/* The View turns: a transform on the icon turns it around its corner, out of view */}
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
