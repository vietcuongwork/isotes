import DayPreview from "@/features/insights/components/DayPreview";
import { barGeometry } from "@/features/insights/helpers/barGeometry";
import { DayPreviewData } from "@/features/insights/helpers/buildDayPreview";
import {
  DaySeries,
  DayTotal,
} from "@/features/insights/helpers/buildDaySeries";
import { dayBarTone, DayBarTone } from "@/features/insights/helpers/dayBarTone";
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
}

interface DayBarProps {
  day: DayTotal;
  bar: ReturnType<typeof barGeometry>;
  tone: DayBarTone;
  currency: Currency;
  preview: DayPreviewData;
  onPress?: () => void;
}

interface DayPlotProps {
  series: DaySeries;
  today: string;
  currency: Currency;
  columnClassName: string;
  gapClassName: string;
  labelClassName?: string;
  onPressDay?: (dateId: string) => void;
  getDayPreview: (dateId: string) => DayPreviewData;
}

const CHART_HEIGHT = 96;
const DASH = "4 4";

const BAR_COLOR: Record<DayBarTone, string> = {
  biggest: "bg-ink-900",
  today: "bg-ink-500",
  plain: "bg-ink-200",
};

const MAX_FITTED_DAYS = 7;

function DayBar(props: DayBarProps) {
  const { day, bar, tone, currency, preview, onPress } = props;
  const amountText = formatDisplayAmount(
    day.total,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    <Host style={{ height: CHART_HEIGHT }}>
      <ContextMenu>
        <ContextMenu.Items>
          <Button
            label="Show in Expenses"
            systemImage="list.bullet.rectangle"
            onPress={onPress}
          />
        </ContextMenu.Items>
        <ContextMenu.Trigger>
          <RNHostView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={formatDayBarLabel(day.dateId, amountText)}
              onPress={onPress}
              className="flex-1 justify-end"
            >
              <View
                className={BAR_COLOR[tone]}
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
  } = props;
  const [plotWidth, setPlotWidth] = useState(0);
  const biggestDay = Math.max(...series.days.map((day) => day.total));
  const averageBottom = (series.average / biggestDay) * CHART_HEIGHT;

  return (
    <View className="gap-space-3">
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
              />
            </View>
          ))}
        </View>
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
            </View>
          );
        })}
      </View>
    </View>
  );
}

function ScrollingDayPlot(props: {
  series: DaySeries;
  today: string;
  currency: Currency;
  onPressDay?: (dateId: string) => void;
  getDayPreview: (dateId: string) => DayPreviewData;
}) {
  const { series, today, currency, onPressDay, getDayPreview } = props;
  const scrollRef = useRef<ScrollView>(null);
  const hasScrolledToEnd = useRef(false);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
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
        columnClassName="w-[36px]"
        gapClassName="gap-space-2"
        labelClassName="-mx-[4px]"
        onPressDay={onPressDay}
        getDayPreview={getDayPreview}
      />
    </ScrollView>
  );
}

export default function DayBarsTile(props: DayBarsTileProps) {
  const { series, today, currency, onPressDay, getDayPreview } = props;

  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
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
        />
      )}

      <Text className="text-ink-500 text-caption">
        Tap a day for its expenses, hold to preview it
      </Text>
    </View>
  );
}
