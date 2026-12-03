import BackButton from "@/components/BackButton";
import ConfirmDialog from "@/components/ConfirmDialog";
import PrimaryButton from "@/components/PrimaryButton";
import { deleteExpense } from "@/db/expenses";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { getExpenseTitle } from "@/domain/expenseTitle";
import AddExpenseBottomSheet from "@/features/addExpense/components/AddExpenseBottomSheet";
import ExpenseDetailPage from "@/features/expenseDetail/components/ExpenseDetailPage";
import PagerPill from "@/features/expenseDetail/components/PagerPill";
import SplitSheet from "@/features/expenseDetail/components/SplitSheet";
import {
  getIndexAfterDelete,
  getIndexAfterEdit,
  getPagerState,
  shouldEndEdit,
} from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import useExpenseDetailScreen from "@/features/expenseDetail/hooks/useExpenseDetailScreen";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { colors } from "@/themes/color";
import { motion } from "@/themes/motion";
import { formatDisplayAmount } from "@/utils/currency";
import { router } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ExpenseDetailScreen() {
  const { expenses, members, currency, ownerId, initialIndex } =
    useExpenseDetailScreen();
  const [pageHeight, setPageHeight] = useState(0);
  // The page on screen. Set when a swipe settles, so the count doesn't change mid-drag
  const [index, setIndex] = useState<number | null>(null);
  const [isSplitOpen, setIsSplitOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const startEdit = useExpenseSheetStore((s) => s.startEdit);
  const endEdit = useExpenseSheetStore((s) => s.endEdit);
  const editingExpenseId = useExpenseSheetStore((s) => s.editingExpenseId);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [justEditedId, setJustEditedId] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);
  const [startIndex] = useState(initialIndex); // the list's initial page stays put after a delete drops the route's expense
  // Set after a delete: the page to scroll to once the store no longer holds the deleted id
  const landingRef = useRef<{ deletedId: string; index: number } | null>(null);
  const deletingRef = useRef(false); // a second tap on Delete does nothing while one runs
  // Set after a saved edit: the id to follow once the store re-sorts, as a new date moves it
  const editLandingRef = useRef<string | null>(null);

  useEffect(() => {
    const landing = landingRef.current;
    if (!landing || expenses.some((e) => e.id === landing.deletedId)) return;
    listRef.current?.scrollToIndex({ index: landing.index, animated: false });
    landingRef.current = null;
  }, [expenses]);

  useEffect(() => {
    const editedId = editLandingRef.current;
    if (!editedId) return;
    const next = getIndexAfterEdit(expenses, editedId);
    if (next === null) return;
    editLandingRef.current = null;
    // The page the list shows: initialIndex already follows the route's expense to its new place
    if (next === (index ?? startIndex)) return;
    listRef.current?.scrollToIndex({ index: next, animated: false });
    setIndex(next);
  }, [expenses, index, startIndex]);

  // A chevron, a settled swipe and the landing after a delete all change the page on screen
  const shownId = expenses[index ?? initialIndex]?.id;
  useEffect(() => {
    if (shouldEndEdit(editingExpenseId, shownId)) endEdit();
  }, [editingExpenseId, shownId, endEdit]);

  // Leaving the screen drops the edit draft too
  useEffect(() => () => endEdit(), [endEdit]);

  // Cleared once the mark has played, so a page that scrolls out and back doesn't replay it
  useEffect(() => {
    if (!justEditedId) return;
    const timer = setTimeout(
      () => setJustEditedId(null),
      motion.markHold + motion.markFade,
    );
    return () => clearTimeout(timer);
  }, [justEditedId]);

  // A stale link goes back from the hook's effect. A deleted expense has an index set
  if (initialIndex === -1 && index === null) return null;

  const current = index ?? initialIndex;
  const currentExpense = expenses[current]; // undefined for a frame after a delete
  const pager = getPagerState(current, expenses.length);

  const onLayout = (e: LayoutChangeEvent) =>
    setPageHeight(e.nativeEvent.layout.height);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.y / pageHeight));
  };

  const handleDelete = async () => {
    const target = expenses[current];
    if (deletingRef.current || !target) return;
    deletingRef.current = true;
    setIsDeleting(true);
    try {
      const result = await deleteExpense(target.id);
      if (__DEV__ && result.kind === "not-found") {
        console.warn("[ExpenseDetail] expense already gone", target.id);
      }
      setIsConfirmOpen(false);
      const next = getIndexAfterDelete(current, expenses.length - 1);
      if (next === null) {
        router.back(); // the only expense: the guard stays on while the screen leaves
        return;
      }
      landingRef.current = { deletedId: target.id, index: next };
      setIndex(next);
    } catch (error) {
      setIsConfirmOpen(false);
      deletingRef.current = false;
      setIsDeleting(false);
      throw error; // the page stays, the error logs in dev
    }
    deletingRef.current = false;
    setIsDeleting(false);
  };

  const handleEdit = () => {
    if (!currentExpense) return;
    startEdit(
      currentExpense.id,
      getDraftFromExpense(currentExpense, currency.decimalDigits),
    );
    setIsEditOpen(true);
  };

  const goTo = (next: number) => {
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
  };

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-space-5 pt-space-2">
        <BackButton onPress={() => router.back()} />
        <Text className="flex-1 text-center text-ink-500 text-label">
          {pager.label}
        </Text>
        <PagerPill
          canUp={pager.canUp}
          canDown={pager.canDown}
          onUp={() => goTo(current - 1)}
          onDown={() => goTo(current + 1)}
        />
      </View>

      <View className="flex-1" onLayout={onLayout}>
        {pageHeight > 0 && (
          <FlatList
            // The first layout can run before the safe area inset applies. A new height remounts
            // the list, so its starting offset is never left over from the old one
            key={pageHeight}
            ref={listRef}
            data={expenses}
            keyExtractor={(e) => e.id}
            renderItem={({ item }) => (
              <View style={{ height: pageHeight }}>
                <ExpenseDetailPage
                  expense={item}
                  members={members}
                  currency={currency}
                  ownerId={ownerId}
                  isJustEdited={item.id === justEditedId}
                  onOpenSplit={() => setIsSplitOpen(true)}
                />
              </View>
            )}
            getItemLayout={(_, i) => ({
              length: pageHeight,
              offset: pageHeight * i,
              index: i,
            })}
            initialScrollIndex={Math.max(index ?? startIndex, 0)}
            snapToInterval={pageHeight}
            disableIntervalMomentum
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            scrollEnabled={expenses.length > 1}
            onMomentumScrollEnd={onMomentumScrollEnd}
          />
        )}
      </View>

      {/* Footer */}
      <View className="flex-row gap-space-3 border-t border-ink-200 bg-ink-50 px-space-5 pb-space-8 pt-space-3">
        <View className="flex-1">
          <PrimaryButton label="Edit expense" onPress={handleEdit} />
        </View>
        {/* NOTE - no token for the 52pt round button, falling back to h-[52px] w-[52px] (the pill's height) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete expense"
          onPress={() => setIsConfirmOpen(true)}
          className="h-[52px] w-[52px] items-center justify-center rounded-pill bg-ink-100"
        >
          <Trash2 size={20} strokeWidth={1.75} color={colors.owe[600]} />
        </Pressable>
      </View>

      {currentExpense && (
        <SplitSheet
          visible={isSplitOpen}
          onClose={() => setIsSplitOpen(false)}
          expense={currentExpense}
          members={members}
          currency={currency}
        />
      )}

      {currentExpense && (
        <AddExpenseBottomSheet
          visible={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          editing={currentExpense}
          onSaved={(id) => {
            editLandingRef.current = id;
            setJustEditedId(id);
          }}
        />
      )}

      {isConfirmOpen && currentExpense && (
        <ConfirmDialog
          title="Delete this expense?"
          body={`${getExpenseTitle(currentExpense)} (${formatDisplayAmount(
            currentExpense.amount,
            currency.symbol,
            currency.decimalDigits,
          )}) leaves the trip, and everyone's balances update to match.`}
          cancelLabel="Keep it"
          actLabel="Delete"
          onCancel={() => setIsConfirmOpen(false)}
          onAct={handleDelete}
          actDisabled={isDeleting}
        />
      )}
    </SafeAreaView>
  );
}
