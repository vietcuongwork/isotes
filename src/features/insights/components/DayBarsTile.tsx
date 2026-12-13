import DayPreview from "@/features/insights/components/DayPreview";
import { barGeometry } from "@/features/insights/helpers/barGeometry";
import { DayPreviewData } from "@/features/insights/helpers/buildDayPreview";
import {
  DaySeries,
  DayTotal,
} from "@/features/insights/helpers/buildDaySeries";
import { dayBarTone, DayBarTone } from "@/features/insights/helpers/dayBarTone";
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
import { Button, ContextMenu, Host, RNHostView } from "@expo/ui/swift-ui";
import { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";

interface DayBarsTileProps {
  series: DaySeries;
  today: string;
  currency: Currency;
  onPressDay?: (dateId: string) => void;
  getDayPreview: (dateId: string) => DayPreviewData;
  onShareDay: (dateId: string) => void;
}

interface DayBarProps {
  day: DayTotal;
  bar: ReturnType<typeof barGeometry>;
  tone: DayBarTone;
  currency: Currency;
  preview: DayPreviewData;
  onPress?: () => void;
  onShare: () => void;
}

interface DayPlotProps {
  series: DaySeries;
  today: string;
  currency: Currency;
  /** Width of each column: flex-1 to share the tile, or a fixed width */
  columnClassName: string;
  /** Space between columns */
  gapClassName: string;
  /** Extra classes for each label line, e.g. room past a narrow column */
  labelClassName?: string;
  onPressDay?: (dateId: string) => void;
  getDayPreview: (dateId: string) => DayPreviewData;
  onShareDay: (dateId: string) => void;
}

// NOTE - no token for the 96 chart height, falling back to a constant (spec "Tokens")
const CHART_HEIGHT = 96;
const DASH = "4 4";

const BAR_COLOR: Record<DayBarTone, string> = {
  biggest: "bg-ink-900",
  today: "bg-ink-500",
  plain: "bg-ink-200",
};

// Up to this many days share the tile's width; past it the plot scrolls
const MAX_FITTED_DAYS = 7;

function DayBar(props: DayBarProps) {
  const { day, bar, tone, currency, preview, onPress, onShare } = props;
  const amountText = formatDisplayAmount(
    day.total,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    // The SwiftUI menu wraps the whole column, so a tiny bar is as easy to hold as a
    // tall one; the Pressable keeps the tap, the label and the trait
    <Host style={{ height: CHART_HEIGHT }}>
      <ContextMenu>
        <ContextMenu.Items>
          <Button
            label="Show in Expenses"
            systemImage="list.bullet.rectangle"
            onPress={onPress}
          />
          <Button
            label="Share this day"
            systemImage="square.and.arrow.up"
            onPress={onShare}
          />
        </ContextMenu.Items>
        <ContextMenu.Trigger>
          <RNHostView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={formatDayBarLabel(day.dateId, amountText)}
              // VoiceOver gets the menu's share as a custom action on the bar
              accessibilityActions={[
                { name: "share", label: "Share this day" },
              ]}
              onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === "share") onShare();
              }}
              onPress={onPress}
              className="flex-1 justify-end"
            >
              <View
                className={BAR_COLOR[tone]}
                // NOTE - no token for a derived bar size: total ÷ biggest day × 96, see barGeometry
                style={{
                  height: bar.height,
                  borderTopLeftRadius: bar.topRadius,
                  borderTopRightRadius: bar.topRadius,
                  borderBottomLeftRadius: bar.bottomRadius,
                  borderBottomRightRadius: bar.bottomRadius,
                }}
              />
            </Pressable>
          </RNHostView>
        </ContextMenu.Trigger>
        <ContextMenu.Preview>
          <RNHostView matchContents>
            <DayPreview preview={preview} />
          </RNHostView>
        </ContextMenu.Preview>
      </ContextMenu>
    </Host>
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

// Bars with the average line over them, and the day labels in the same
// columns. The line spans the whole plot, scrolled content included.
function DayPlot(props: DayPlotProps) {
  const {
    series,
    today,
    currency,
    columnClassName,
    gapClassName,
    labelClassName,
    onPressDay,
    getDayPreview,
    onShareDay,
  } = props;
  // The plot's width in points. The line used width="100%" and kept the
  // width it first drew at when a live update added days. why: [[Debug_insights-average-line-cut-off]]
  const [plotWidth, setPlotWidth] = useState(0);
  const biggestDay = Math.max(...series.days.map((day) => day.total));
  const averageBottom = (series.average / biggestDay) * CHART_HEIGHT;

  return (
    <View className="gap-space-3">
      {/* Bars, with the average line over them */}
      <View
        style={{ height: CHART_HEIGHT }}
        onLayout={(event) => setPlotWidth(event.nativeEvent.layout.width)}
      >
        <View className={cn("flex-1 flex-row items-end", gapClassName)}>
          {series.days.map((day) => (
            <View key={day.dateId} className={columnClassName}>
              <DayBar
                day={day}
                bar={barGeometry({
                  ratio: day.total / biggestDay,
                  chartHeight: CHART_HEIGHT,
                })}
                tone={dayBarTone({
                  dateId: day.dateId,
                  highlightDateId: series.highlightDateId,
                  today,
                })}
                currency={currency}
                preview={getDayPreview(day.dateId)}
                onPress={onPressDay && (() => onPressDay(day.dateId))}
                onShare={() => onShareDay(day.dateId)}
              />
            </View>
          ))}
        </View>
        {/* NOTE - no token for the 2 px dashed line; bottom is average ÷ biggest × 96, less half the stroke */}
        {plotWidth > 0 && (
          <View
            pointerEvents="none"
            className="absolute left-0"
            style={{ bottom: averageBottom - 1 }}
          >
            <Svg width={plotWidth} height={2}>
              <Line
                x1={0}
                y1={1}
                x2={plotWidth}
                y2={1}
                stroke={colors.ink[500]}
                strokeWidth={2}
                strokeDasharray={DASH}
              />
            </Svg>
          </View>
        )}
      </View>

      {/* Day labels, in the same columns as the bars */}
      <View className={cn("flex-row", gapClassName)}>
        {series.days.map((day) => {
          const isToday = day.dateId === today;
          return (
            <View
              key={day.dateId}
              className={cn(columnClassName, "items-center")}
            >
              <Text
                numberOfLines={1}
                className={cn(
                  "text-caption",
                  labelClassName,
                  isToday
                    ? "font-outfit-semibold text-ink-900"
                    : "text-ink-500",
                )}
              >
                {isToday ? "Today" : formatDayColumnLabel(day.dateId)}
              </Text>
              <Text
                numberOfLines={1}
                style={tabularNums}
                className={cn("text-ink-900 text-label", labelClassName)}
              >
                {formatCompactAmount(day.total)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// Past 7 days the plot scrolls sideways in fixed columns, so the 8th peeks in
// at the edge, and it opens at the end, on the latest days
function ScrollingDayPlot(props: {
  series: DaySeries;
  today: string;
  currency: Currency;
  onPressDay?: (dateId: string) => void;
  getDayPreview: (dateId: string) => DayPreviewData;
  onShareDay: (dateId: string) => void;
}) {
  const { series, today, currency, onPressDay, getDayPreview, onShareDay } =
    props;
  const scrollRef = useRef<ScrollView>(null);
  // Only the first layout jumps to the end; a live update keeps the
  // position the user scrolled to
  const hasScrolledToEnd = useRef(false);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      // NOTE - no token for 4, falling back to px-[4px]: room for the first and last labels' overhang
      contentContainerClassName="px-[4px]"
      onContentSizeChange={() => {
        if (hasScrolledToEnd.current) return;
        hasScrolledToEnd.current = true;
        scrollRef.current?.scrollToEnd({ animated: false });
      }}
    >
      <DayPlot
        series={series}
        today={today}
        currency={currency}
        // NOTE - no token for the 36 column width (board StateLongTrip), falling back to w-[36px]
        columnClassName="w-[36px]"
        gapClassName="gap-space-2"
        // NOTE - no token for -4, falling back to -mx-[4px]: half the 8 gap on each side, so "Wed 11" fits a 36 column
        labelClassName="-mx-[4px]"
        onPressDay={onPressDay}
        getDayPreview={getDayPreview}
        onShareDay={onShareDay}
      />
    </ScrollView>
  );
}

export default function DayBarsTile(props: DayBarsTileProps) {
  const { series, today, currency, onPressDay, getDayPreview, onShareDay } =
    props;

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

      {series.days.length > MAX_FITTED_DAYS ? (
        <ScrollingDayPlot
          series={series}
          today={today}
          currency={currency}
          onPressDay={onPressDay}
          getDayPreview={getDayPreview}
          onShareDay={onShareDay}
        />
      ) : (
        <DayPlot
          series={series}
          today={today}
          currency={currency}
          columnClassName="flex-1"
          gapClassName="gap-space-4"
          onPressDay={onPressDay}
          getDayPreview={getDayPreview}
          onShareDay={onShareDay}
        />
      )}

      <Text className="text-ink-500 text-caption">
        Tap a day to see its expenses
      </Text>
    </View>
  );
}
