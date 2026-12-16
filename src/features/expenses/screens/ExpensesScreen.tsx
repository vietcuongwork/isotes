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
import { FlashList, FlashListRef } from "@shopify/flash-list";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import useExpensesScreen from "../hooks/useExpensesScreen";

// NOTE - no token for 120 (64 tab bar + 32 bottom offset + 24 space-6), as the last day card's bottom padding: a row brought into view rests where the last row does
const TAB_BAR_CLEARANCE = 120;
// An animated scroll sent before the tab's list rejoins the window lands in
// one step (why: [[Debug_insights-landing-no-animation]]); a drag in this wait cancels the landing
const LANDING_DELAY_MS = 100;

interface ScrollTarget {
  index: number;
  expenseId?: string;
}

// How far past the day's top to scroll so the target row clears the floating
// tab bar; 0 until the row has reported its bottom edge
function rowLift(
  target: ScrollTarget,
  rowBottoms: Map<string, number>,
  listHeight: number,
): number {
  const rowBottom = target.expenseId
    ? rowBottoms.get(target.expenseId)
    : undefined;
  return rowBottom === undefined
    ? 0
    : Math.max(0, rowBottom - (listHeight - TAB_BAR_CLEARANCE));
}

// Puts the day's card at the list's top, lifted by `lift`. The list stops at
// its end, so the last days can't reach the top
function scrollToTarget(
  list: FlashListRef<ExpenseDay> | null,
  target: ScrollTarget,
  lift: number,
): Promise<void> {
  // FlashList adds viewOffset where FlatList subtracted it
  return (
    list?.scrollToIndex({
      index: target.index,
      viewPosition: 0,
      viewOffset: lift,
      animated: true,
    }) ?? Promise.resolve()
  );
}

// With no day card to carry the tab bar clearance, the empty state does, so it centres above the bar
function EmptyWithClearance() {
  return (
    <View className="flex-1" style={{ paddingBottom: TAB_BAR_CLEARANCE }}>
      <ExpenseEmpty />
    </View>
  );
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
  const listRef = useRef<FlashListRef<ExpenseDay>>(null);
  const listHeight = useRef(0);
  // Each row's bottom edge from its day card's top, header included
  const rowBottoms = useRef(new Map<string, number>());
  const scrollTarget = useRef<ScrollTarget | null>(null);

  // The target stays set until the scroll settles, so a drag (which clears it)
  // stops the second call. On a first visit the target row reports its edge
  // only once its day renders, so the lift is checked again after the scroll
  const landOnTarget = useCallback(() => {
    const target = scrollTarget.current;
    if (!target) return;
    const lift = rowLift(target, rowBottoms.current, listHeight.current);
    void scrollToTarget(listRef.current, target, lift).then(() => {
      if (scrollTarget.current !== target) return;
      scrollTarget.current = null;
      const settledLift = rowLift(
        target,
        rowBottoms.current,
        listHeight.current,
      );
      if (settledLift > lift) {
        void scrollToTarget(listRef.current, target, settledLift);
      }
    });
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
      setTimeout(landOnTarget, LANDING_DELAY_MS);
    }
    router.setParams({ day: undefined, expenseId: undefined });
  }, [focusDay, focusExpenseId, isFocused, days, landOnTarget]);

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
        <FlashList
          ref={listRef}
          // A drag ends the landing, so a call still waiting does nothing
          onScrollBeginDrag={() => {
            scrollTarget.current = null;
          }}
          onLayout={(event) => {
            listHeight.current = event.nativeEvent.layout.height;
          }}
          // FlashList keeps the visible rows in place when a day is added at
          // the top, which scrolled the header away; FlatList never did
          maintainVisibleContentPosition={{ disabled: true }}
          data={days}
          keyExtractor={(day) => day.dateId}
          renderItem={({ item: day, index }) => (
            // The last card carries the tab bar clearance: FlashList's scroll
            // limit counts item heights, not the content padding
            <View
              style={
                index === days.length - 1
                  ? { paddingBottom: TAB_BAR_CLEARANCE }
                  : undefined
              }
            >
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
            </View>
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
          ListEmptyComponent={EmptyWithClearance}
          ItemSeparatorComponent={DaySeparator}
          contentContainerClassName="grow px-space-5 pt-space-3"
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
