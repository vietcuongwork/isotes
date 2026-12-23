import { colors } from "@/themes/color";
import { fontFamily, textStyle } from "@/themes/typography";
import {
  Calendar,
  fromDateId,
  toDateId,
  useCalendar,
  type CalendarDayMetadata,
  type CalendarTheme,
} from "@marceloterreiro/flash-calendar";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

const DAY_HEIGHT = 44;
const DAY_INSET = 2;
const DAY_CIRCLE_RADIUS = 999;
const RING = 1.5;

const micro = textStyle("micro");
const body = textStyle("body");
const semibold = fontFamily["outfit-semibold"];

const theme: CalendarTheme = {
  itemWeekName: {
    content: { ...micro, color: colors.ink[500] },
  },
  itemDay: {
    idle: ({ isDifferentMonth }) => ({
      container: {
        aspectRatio: 1,
        margin: DAY_INSET,
        borderWidth: RING,
        borderColor: "transparent",
        backgroundColor: "transparent",
      },
      content: {
        ...body,
        fontVariant: ["tabular-nums"],
        color: isDifferentMonth ? colors.ink[300] : colors.ink[900],
      },
    }),
    today: () => ({
      container: {
        aspectRatio: 1,
        margin: DAY_INSET,
        borderRadius: DAY_CIRCLE_RADIUS,
        borderTopLeftRadius: DAY_CIRCLE_RADIUS,
        borderTopRightRadius: DAY_CIRCLE_RADIUS,
        borderBottomLeftRadius: DAY_CIRCLE_RADIUS,
        borderBottomRightRadius: DAY_CIRCLE_RADIUS,
        borderWidth: RING,
        borderColor: colors.ink[900],
        backgroundColor: "transparent",
      },
      content: {
        ...body,
        fontVariant: ["tabular-nums"],
        color: colors.ink[900],
      },
    }),
    active: ({ isToday }) => ({
      container: {
        aspectRatio: 1,
        margin: DAY_INSET,
        borderWidth: RING,
        borderColor: isToday ? colors.ink[900] : "transparent",
        borderRadius: DAY_CIRCLE_RADIUS,
        borderTopLeftRadius: DAY_CIRCLE_RADIUS,
        borderTopRightRadius: DAY_CIRCLE_RADIUS,
        borderBottomLeftRadius: DAY_CIRCLE_RADIUS,
        borderBottomRightRadius: DAY_CIRCLE_RADIUS,
        backgroundColor: colors.shine[100],
      },
      content: {
        ...body,
        fontFamily: semibold,
        fontVariant: ["tabular-nums"],
        color: colors.shine[700],
      },
    }),
  },
};

const startOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);

interface DateCalendarProps {
  calendarMonthId: string;
  selectedDateId: string;
  onSelectDate: (dateId: string) => void;
  onMonthChange: (monthId: string) => void;
}

export default function DateCalendar(props: DateCalendarProps) {
  const { calendarMonthId, selectedDateId, onSelectDate, onMonthChange } =
    props;

  const { weeksList, calendarRowMonth, weekDaysList } = useCalendar({
    calendarMonthId,
    calendarFirstDayOfWeek: "monday",
    calendarActiveDateRanges: [
      { startId: selectedDateId, endId: selectedDateId },
    ],
  });

  const handleDayPress = (metadata: CalendarDayMetadata) => {
    onSelectDate(metadata.id);
    if (metadata.isDifferentMonth) {
      onMonthChange(toDateId(startOfMonth(metadata.date)));
    }
  };

  const goToMonth = (delta: number) => {
    const current = fromDateId(calendarMonthId);
    onMonthChange(
      toDateId(new Date(current.getFullYear(), current.getMonth() + delta, 1)),
    );
  };

  return (
    <View className="items-center gap-space-1">
      <View className="w-full flex-row items-center justify-between">
        <Text className="text-ink-900 text-heading">{calendarRowMonth}</Text>
        <View className="-mr-[10px] flex-row">
          <Pressable
            onPress={() => goToMonth(-1)}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            className="h-[44px] w-[44px] items-center justify-center"
          >
            <ChevronLeft size={20} color={colors.ink[900]} />
          </Pressable>
          <Pressable
            onPress={() => goToMonth(1)}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            className="h-[44px] w-[44px] items-center justify-center"
          >
            <ChevronRight size={20} color={colors.ink[900]} />
          </Pressable>
        </View>
      </View>

      <View className="w-full">
        <Calendar.Row.Week>
          {weekDaysList.map((weekDay, i) => (
            <Calendar.Item.WeekName
              key={i}
              height={32}
              theme={theme.itemWeekName}
            >
              {weekDay}
            </Calendar.Item.WeekName>
          ))}
        </Calendar.Row.Week>

        {weeksList.map((week, index) => (
          <Calendar.Row.Week key={index}>
            {week.map((dayProps) => (
              <Calendar.Item.Day.WithContainer
                key={dayProps.id}
                metadata={dayProps}
                onPress={() => handleDayPress(dayProps)}
                dayHeight={DAY_HEIGHT}
                daySpacing={0}
                theme={theme.itemDay}
              >
                {dayProps.displayLabel}
              </Calendar.Item.Day.WithContainer>
            ))}
          </Calendar.Row.Week>
        ))}
      </View>
    </View>
  );
}
