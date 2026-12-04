import { deleteExpense } from "@/db/expenses";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { getOwnerId } from "@/domain/memberHelpers";
import {
  getIndexAfterDelete,
  getIndexAfterEdit,
  getPagerState,
  shouldEndEdit,
} from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { motion } from "@/themes/motion";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";

export default function useExpenseDetailScreen() {
  const { expenseId } = useLocalSearchParams<{
    tripId: string;
    expenseId: string;
  }>();
  const expenses = useExpenseSheetStore((s) => s.expenses);
  const members = useExpenseSheetStore((s) => s.members);
  const currency = useExpenseSheetStore((s) => s.currency);
  const startEdit = useExpenseSheetStore((s) => s.startEdit);
  const endEdit = useExpenseSheetStore((s) => s.endEdit);
  const editingExpenseId = useExpenseSheetStore((s) => s.editingExpenseId);
  // Above the state group because startIndex seeds from it
  const initialIndex = expenses.findIndex((e) => e.id === expenseId);
  const [pageHeight, setPageHeight] = useState(0);
  // The page on screen. Set when a swipe settles, so the count doesn't change mid-drag
  const [index, setIndex] = useState<number | null>(null);
  const [startIndex] = useState(initialIndex); // the list's initial page stays put after a delete drops the route's expense
  const [isSplitOpen, setIsSplitOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [justEditedId, setJustEditedId] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);
  // Set after a delete: the page to scroll to once the store no longer holds the deleted id
  const landingRef = useRef<{ deletedId: string; index: number } | null>(null);
  const deletingRef = useRef(false); // a second tap on Delete does nothing while one runs
  // Set after a saved edit: the id to follow once the store re-sorts, as a new date moves it
  const editLandingRef = useRef<string | null>(null);
  // Set by a pager tap: the page its scroll heads to. A second tap ends the first scroll early,
  // and that scroll's end event reports where it stopped
  const scrollTargetRef = useRef<number | null>(null);

  const ownerId = getOwnerId(members);
  // An id the store doesn't hold renders nothing (no path opens one). A deleted expense has an index set
  const isMissing = initialIndex === -1 && index === null;
  const current = index ?? initialIndex;
  // A chevron, a settled swipe and the landing after a delete all change it
  const currentExpense = expenses[current]; // undefined for a frame after a delete
  const shownId = currentExpense?.id;
  const pager = getPagerState(current, expenses.length);
  const listStartIndex = Math.max(index ?? startIndex, 0);

  const onLayout = (e: LayoutChangeEvent) =>
    setPageHeight(e.nativeEvent.layout.height);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const settled = Math.round(e.nativeEvent.contentOffset.y / pageHeight);
    const target = scrollTargetRef.current;
    if (target !== null && settled !== target) return;
    scrollTargetRef.current = null;
    setIndex(settled);
  };

  // A drag takes over from a tap's scroll, so its own settle counts
  const onScrollBeginDrag = () => {
    scrollTargetRef.current = null;
  };

  const goTo = (next: number) => {
    scrollTargetRef.current = next;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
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

  const handleEditSaved = (id: string) => {
    editLandingRef.current = id;
    setJustEditedId(id);
  };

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

  return {
    expenses,
    members,
    currency,
    ownerId,
    isMissing,
    current,
    currentExpense,
    pager,
    listRef,
    pageHeight,
    listStartIndex,
    justEditedId,
    isSplitOpen,
    setIsSplitOpen,
    isEditOpen,
    setIsEditOpen,
    isConfirmOpen,
    setIsConfirmOpen,
    isDeleting,
    onLayout,
    onMomentumScrollEnd,
    onScrollBeginDrag,
    goTo,
    handleDelete,
    handleEdit,
    handleEditSaved,
  };
}
