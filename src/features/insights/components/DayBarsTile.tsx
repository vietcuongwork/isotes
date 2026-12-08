import {
  DaySeries,
  DayTotal,
} from "@/features/insights/helpers/buildDaySeries";
import { formatCompactAmount } from "@/features/insights/helpers/formatCompactAmount";
import {
  formatDayBarLabel,
  formatDayColumnLabel,
} from "@/features/insights/helpers/formatDayBarLabel";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { cn } from "@/utils/cn";
import { formatDisplayAmount } from "@/utils/currency";
import { Pressable, Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";

interface DayBarsTileProps {
  series: DaySeries;
  currency: Currency;
}

interface DayBarProps {
  day: DayTotal;
  height: number;
  isHighlighted: boolean;
  currency: Currency;
}

// NOTE - no token for the 96 chart height, falling back to a constant (spec "Tokens")
const CHART_HEIGHT = 96;
const DASH = "4 4";

function DayBar(props: DayBarProps) {
  const { day, height, isHighlighted, currency } = props;
  const amountText = formatDisplayAmount(
    day.total,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={formatDayBarLabel(day.dateId, amountText)}
      // NOTE - no token for the bar's 4 bottom corners, falling back to rounded-b-[4px]
      className={cn(
        "rounded-b-[4px] rounded-t-sm",
        isHighlighted ? "bg-ink-900" : "bg-ink-200",
      )}
      // NOTE - no token for a derived bar height: total ÷ biggest day × 96
      style={{ height }}
    />
  );
}

function AverageLegend(props: { average: string }) {
  const { average } = props;

  return (
    <View className="flex-row items-center gap-space-1">
      {/* NOTE - no token for the 16 legend dash, falling back to a 16 × 2 Svg */}
      <Svg width={16} height={2}>
        <Line
          x1={0}
          y1={1}
          x2={16}
          y2={1}
          stroke={colors.ink[500]}
          strokeWidth={2}
          strokeDasharray={DASH}
        />
      </Svg>
      <Text style={tabularNums} className="text-ink-500 text-caption">
        avg {average}
      </Text>
    </View>
  );
}

export default function DayBarsTile(props: DayBarsTileProps) {
  const { series, currency } = props;
  const biggestDay = Math.max(...series.days.map((day) => day.total));
  const averageBottom = (series.average / biggestDay) * CHART_HEIGHT;
  const isOngoing = series.kind === "ongoing";

  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      {/* Tile header */}
      <View className="flex-row items-center justify-between">
        <Text className="text-ink-500 text-micro">Each day</Text>
        <AverageLegend
          average={formatDisplayAmount(
            series.average,
            currency.symbol,
            currency.decimalDigits,
          )}
        />
      </View>

      {/* Bars, with the average line over them */}
      <View style={{ height: CHART_HEIGHT }}>
        <View className="flex-1 flex-row items-end gap-space-4">
          {series.days.map((day) => (
            <View key={day.dateId} className="flex-1">
              {day.total > 0 && (
                <DayBar
                  day={day}
                  height={(day.total / biggestDay) * CHART_HEIGHT}
                  isHighlighted={day.dateId === series.highlightDateId}
                  currency={currency}
                />
              )}
            </View>
          ))}
        </View>
        {/* NOTE - no token for the 2 px dashed line; bottom is average ÷ biggest × 96, less half the stroke */}
        <View
          pointerEvents="none"
          className="absolute left-0 right-0"
          style={{ bottom: averageBottom - 1 }}
        >
          <Svg width="100%" height={2}>
            <Line
              x1="0"
              y1={1}
              x2="100%"
              y2={1}
              stroke={colors.ink[500]}
              strokeWidth={2}
              strokeDasharray={DASH}
            />
          </Svg>
        </View>
      </View>

      {/* Day labels, in the same columns as the bars */}
      <View className="flex-row gap-space-4">
        {series.days.map((day) => {
          const isToday = isOngoing && day.dateId === series.highlightDateId;
          return (
            <View key={day.dateId} className="flex-1 items-center">
              <Text
                numberOfLines={1}
                className={cn(
                  "text-caption",
                  isToday
                    ? "font-outfit-semibold text-ink-900"
                    : "text-ink-500",
                )}
              >
                {isToday ? "Today" : formatDayColumnLabel(day.dateId)}
              </Text>
              {/* An empty day has no bar and no amount */}
              {day.total > 0 && (
                <Text
                  numberOfLines={1}
                  style={tabularNums}
                  className="text-ink-900 text-label"
                >
                  {formatCompactAmount(day.total)}
                </Text>
              )}
            </View>
          );
        })}
      </View>

      <Text className="text-ink-500 text-caption">
        Tap a day to see its expenses
      </Text>
    </View>
  );
}
