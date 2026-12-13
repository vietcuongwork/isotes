import AddExpenseBottomSheet from "@/features/addExpense/components/AddExpenseBottomSheet";
import ExpenseDayCard from "@/features/expenses/components/ExpenseDayCard";
import ExpenseEmpty from "@/features/expenses/components/ExpenseEmpty";
import TripHeader from "@/features/expenses/components/TripHeader";
import TripPeopleRow from "@/features/expenses/components/TripPeopleRow";
import TripSummaryTiles from "@/features/expenses/components/TripSummaryTiles";
import {
  ExpenseDay,
  getTripSummary,
  groupExpensesByDay,
} from "@/features/expenses/helpers/expensesHelpers";
import { useTripDrawerStore } from "@/stores/useTripDrawerStore";
import { colors } from "@/themes/color";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Menu, Plus } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import useExpensesScreen from "../hooks/useExpensesScreen";

// NOTE - no token for 120 (64 tab bar + 32 bottom offset + 24 space-6), as the list's bottom padding: a row brought into view rests where the last row does
const TAB_BAR_CLEARANCE = 120;
// Retries while the list hasn't measured the day yet: a cold mount of a
// 13-day trip took 5, the first 4 with nothing measured
const MAX_SCROLL_RETRIES = 10;
// TEMP: 50 ms, slowed so a drag can land before the retry. T19 saves this as a patch and removes it
const SCROLL_RETRY_MS = 1000;
// An animated scroll sent as the tab comes into focus lands with no animation
// (inferred: the tab's native view isn't attached yet). requestAnimationFrame is
// setTimeout(0) here, and animated 2 of 4 times
const LANDING_DELAY_MS = 100;

interface ScrollTarget {
  index: number;
  expenseId?: string;
}

// Puts the day's card at the list's top, or higher when the target row would
// otherwise sit under the floating tab bar. The list stops at its end, so the
// last days can't reach the top
function scrollToTarget(
  list: FlatList<ExpenseDay> | null,
  target: ScrollTarget,
  rowBottoms: Map<string, number>,
  listHeight: number,
  animated: boolean,
) {
  const rowBottom = target.expenseId
    ? rowBottoms.get(target.expenseId)
    : undefined;
  const overflow =
    rowBottom === undefined
      ? 0
      : Math.max(0, rowBottom - (listHeight - TAB_BAR_CLEARANCE));
  list?.scrollToIndex({
    index: target.index,
    viewPosition: 0,
    viewOffset: -overflow,
    animated,
  });
}

function DaySeparator() {
  return <View className="h-space-5" />;
}

export default function ExpensesScreen() {
  const [isAddExpenseOpen, setAddExpenseOpen] = useState(false);
  const openDrawer = useTripDrawerStore((state) => state.open);
  const {
    transformedTrip: trip,
    transformedExpenses,
    transformedMembers,
    transformedPayments,
    viewerMemberId,
  } = useExpensesScreen();
  // StatusBar props merge in mount order and Trips stays mounted under this
  // screen, so dark text is rendered only while the tab is on top
  const isFocused = useIsFocused();
  // Insights opens this tab at a day, and optionally an expense in it
  const { day: focusDay, expenseId: focusExpenseId } = useLocalSearchParams<{
    day?: string;
    expenseId?: string;
  }>();
  const listRef = useRef<FlatList<ExpenseDay>>(null);
  const listHeight = useRef(0);
  // Each row's bottom edge from its day card's top, header included
  const rowBottoms = useRef(new Map<string, number>());
  const scrollTarget = useRef<ScrollTarget | null>(null);
  const scrollRetries = useRef(0);
  const scrollFailed = useRef(false);

  // scrollToIndex calls onScrollToIndexFailed before it returns, so no call
  // means the scroll is on its way and the target is done
  const tryScroll = useCallback((animated: boolean) => {
    if (!scrollTarget.current) return;
    scrollFailed.current = false;
    scrollToTarget(
      listRef.current,
      scrollTarget.current,
      rowBottoms.current,
      listHeight.current,
      animated,
    );
    if (!scrollFailed.current) scrollTarget.current = null;
  }, []);

  const days = groupExpensesByDay(transformedExpenses);
  const now = new Date();

  // Scrolls once, then clears the params, so a later return keeps the
  // user's own scroll. A day with no card (deleted since) only clears
  useEffect(() => {
    if (!focusDay || !isFocused || days.length === 0) return;
    const index = days.findIndex((day) => day.dateId === focusDay);
    if (index !== -1) {
      scrollTarget.current = { index, expenseId: focusExpenseId };
      scrollRetries.current = 0;
      setTimeout(() => tryScroll(true), LANDING_DELAY_MS);
    }
    router.setParams({ day: undefined, expenseId: undefined });
  }, [focusDay, focusExpenseId, isFocused, days, tryScroll]);

  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-ink-50">
      {isFocused && <StatusBar style="dark" />}

      {/* Menu row, fixed while the list scrolls */}
      <View className="px-space-5">
        {/* //NOTE - no token for the 44pt touch target, falling back to h-[44px] w-[44px] */}
        {/* //NOTE - no token for 10, falling back to -ml-[10px]: (44 target − 24 icon) / 2 lines the icon up with the gutter */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          onPress={openDrawer}
          className="-ml-[10px] h-[44px] w-[44px] items-center justify-center"
        >
          <Menu size={24} color={colors.ink[900]} />
        </Pressable>
      </View>

      {/* Waits for the trip, so the empty state can't flash while loading */}
      {trip && (
        <FlatList
          ref={listRef}
          // A drag ends the landing, so a retry already scheduled does nothing
          onScrollBeginDrag={() => {
            scrollTarget.current = null;
          }}
          onLayout={(event) => {
            listHeight.current = event.nativeEvent.layout.height;
          }}
          // Day cards differ in height, so a day not measured yet is jumped
          // to by the average height, then tried again. Neither animates: an
          // animation cut off every retry reads as a stepped scroll
          onScrollToIndexFailed={(info) => {
            scrollFailed.current = true;
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            });
            if (scrollRetries.current >= MAX_SCROLL_RETRIES) return;
            scrollRetries.current += 1;
            setTimeout(() => tryScroll(false), SCROLL_RETRY_MS);
          }}
          data={days}
          keyExtractor={(day) => day.dateId}
          renderItem={({ item: day }) => (
            <ExpenseDayCard
              day={day}
              members={transformedMembers}
              viewerMemberId={viewerMemberId}
              currency={trip.currency}
              now={now}
              onRowLayout={(expenseId, bottom) =>
                rowBottoms.current.set(expenseId, bottom)
              }
            />
          )}
          ListHeaderComponent={
            <View className="gap-space-5 pb-space-5">
              <TripHeader trip={trip} now={now} />
              <TripPeopleRow members={transformedMembers} tripId={trip.id} />
              <TripSummaryTiles
                summary={getTripSummary(
                  transformedExpenses,
                  transformedPayments,
                  viewerMemberId,
                  trip.currency.decimalDigits,
                )}
                currency={trip.currency}
              />
            </View>
          }
          ListEmptyComponent={ExpenseEmpty}
          ItemSeparatorComponent={DaySeparator}
          // NOTE - no token for 120 (64 tab bar + 32 bottom offset + 24 space-6), falling back to pb-[120px]
          contentContainerClassName="grow px-space-5 pb-[120px] pt-space-3"
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Docked FAB (fab-docked, 64): in the 76 the tab bar leaves on this route, level with it */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        className="absolute bottom-space-8 right-space-5 h-space-16 w-space-16 items-center justify-center rounded-pill bg-ink-900 shadow-lifted"
        onPress={() => setAddExpenseOpen(true)}
      >
        <Plus size={24} color={colors.card} />
      </Pressable>
      {/* Modal sheet: renders above everything, wherever it sits in the tree */}
      <AddExpenseBottomSheet
        visible={isAddExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        mode={{ kind: "add" }}
      />
    </SafeAreaView>
  );
}
