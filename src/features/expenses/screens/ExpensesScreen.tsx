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

const TAB_BAR_CLEARANCE = 120;
const LANDING_DELAY_MS = 100;

interface ScrollTarget {
  index: number;
  expenseId?: string;
}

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

function scrollToTarget(
  list: FlashListRef<ExpenseDay> | null,
  target: ScrollTarget,
  lift: number,
): Promise<void> {
  return (
    list?.scrollToIndex({
      index: target.index,
      viewPosition: 0,
      viewOffset: lift,
      animated: true,
    }) ?? Promise.resolve()
  );
}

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
  const isFocused = useIsFocused();
  const { day: focusDay, expenseId: focusExpenseId } = useLocalSearchParams<{
    day?: string;
    expenseId?: string;
  }>();
  const listRef = useRef<FlashListRef<ExpenseDay>>(null);
  const listHeight = useRef(0);
  const rowBottoms = useRef(new Map<string, number>());
  const scrollTarget = useRef<ScrollTarget | null>(null);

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

      <View className="px-space-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          onPress={openDrawer}
          className="-ml-[10px] h-[44px] w-[44px] items-center justify-center"
        >
          <Menu size={24} color={colors.ink[900]} />
        </Pressable>
      </View>

      {trip && (
        <FlashList
          ref={listRef}
          onScrollBeginDrag={() => {
            scrollTarget.current = null;
          }}
          onLayout={(event) => {
            listHeight.current = event.nativeEvent.layout.height;
          }}
          maintainVisibleContentPosition={{ disabled: true }}
          data={days}
          keyExtractor={(day) => day.dateId}
          renderItem={({ item: day, index }) => (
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

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        className="absolute bottom-space-8 right-space-5 h-space-16 w-space-16 items-center justify-center rounded-pill bg-ink-900 shadow-lifted"
        onPress={() => setAddExpenseOpen(true)}
      >
        <Plus size={24} color={colors.card} />
      </Pressable>
      <AddExpenseBottomSheet
        visible={isAddExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        mode={{ kind: "add" }}
      />
    </SafeAreaView>
  );
}
