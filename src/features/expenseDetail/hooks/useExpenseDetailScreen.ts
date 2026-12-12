import { getPhotosByTripId } from "@/db/expensePhotos";
import { getRevisionCountsByTripId } from "@/db/expenseRevisions";
import { deleteExpense } from "@/db/expenses";
import { deletePhotoFiles } from "@/domain/photoFiles";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { getOwnerId } from "@/domain/memberHelpers";
import { transformExpensePhotoRow } from "@/domain/transforms";
import {
  getIndexAfterDelete,
  getPagerState,
  shouldEndEdit,
} from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { motion } from "@/themes/motion";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";

export default function useExpenseDetailScreen() {
  const { tripId, expenseId } = useLocalSearchParams<{
    tripId: string;
    expenseId: string;
  }>();
  const expenses = useExpenseSheetStore((s) => s.expenses);
  const members = useExpenseSheetStore((s) => s.members);
  const currency = useExpenseSheetStore((s) => s.currency);
  const startEdit = useExpenseSheetStore((s) => s.startEdit);
  const endEdit = useExpenseSheetStore((s) => s.endEdit);
  const editingExpenseId = useExpenseSheetStore((s) => s.editingExpenseId);
  const [pageHeight, setPageHeight] = useState(0);
  // The expense on screen. The page number follows it, so a re-sort (an edit's new date)
  // keeps the same expense on screen. why: [[Debug_edit-landing-after-close]]
  const [shownId, setShownId] = useState(expenseId);
  const [isSplitOpen, setIsSplitOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [justEditedId, setJustEditedId] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const listRef = useRef<FlatList>(null);
  const deletingRef = useRef(false); // a second tap on Delete does nothing while one runs
  // Set by a pager tap: the page its scroll heads to. A second tap ends the first scroll early,
  // and that scroll's end event reports where it stopped
  const scrollTargetRef = useRef<number | null>(null);
  const { data: countRows } = useLiveQuery(getRevisionCountsByTripId(tripId), [
    tripId,
  ]);
  // Per expense: how many saves it has and when the newest one happened
  const revisionInfo = useMemo(
    () =>
      new Map(
        countRows.map((row) => [
          row.expenseId,
          { count: row.count, lastAt: row.lastAt },
        ]),
      ),
    [countRows],
  );

  // One live query per concern, so a photo write doesn't re-run the revision counts (ADR 0005)
  const { data: photoRows } = useLiveQuery(getPhotosByTripId(tripId), [tripId]);
  const photosByExpense = useMemo(() => {
    const map = new Map<string, ExpensePhoto[]>();
    for (const row of photoRows) {
      const photo = transformExpensePhotoRow(row);
      map.set(photo.expenseId, [...(map.get(photo.expenseId) ?? []), photo]);
    }
    return map;
  }, [photoRows]);

  const ownerId = getOwnerId(members);
  const current = expenses.findIndex((e) => e.id === shownId);
  // An id the store doesn't hold renders nothing: no path opens one
  const isMissing = current === -1;
  const currentExpense = expenses[current];
  const pager = getPagerState(current, expenses.length);
  const listStartIndex = Math.max(current, 0); // FlatList reads it on mount only

  const onLayout = (e: LayoutChangeEvent) =>
    setPageHeight(e.nativeEvent.layout.height);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const settled = Math.round(e.nativeEvent.contentOffset.y / pageHeight);
    const target = scrollTargetRef.current;
    if (target !== null && settled !== target) return;
    scrollTargetRef.current = null;
    const settledExpense = expenses[settled];
    if (settledExpense) setShownId(settledExpense.id);
  };

  // A drag takes over from a tap's scroll, so its own settle counts
  const onScrollBeginDrag = () => {
    scrollTargetRef.current = null;
  };

  const goTo = (next: number) => {
    const nextExpense = expenses[next];
    if (!nextExpense) return;
    scrollTargetRef.current = next;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setShownId(nextExpense.id);
  };

  const handleDelete = async () => {
    const target = currentExpense;
    if (deletingRef.current || !target) return;
    deletingRef.current = true;
    setIsDeleting(true);
    const remaining = expenses.filter((e) => e.id !== target.id);
    const next = getIndexAfterDelete(current, remaining.length);
    // Before the delete, so no render shows an id the store no longer holds. The dialog
    // closes first: its body names the shown expense
    setIsConfirmOpen(false);
    if (next !== null) setShownId(remaining[next].id);
    try {
      const result = await deleteExpense(target.id);
      if (result.kind === "deleted") {
        deletePhotoFiles(result.photoFileNames); // after the commit
      } else if (__DEV__) {
        console.warn("[ExpenseDetail] expense already gone", target.id);
      }
      if (next === null) {
        router.back(); // the only expense: the guard stays on while the screen leaves
        return;
      }
    } catch (error) {
      setShownId(target.id); // the expense stays, so the page goes back to it
      deletingRef.current = false;
      setIsDeleting(false);
      throw error; // the error logs in dev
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

  // Once the sheet has closed, so the mark plays on a visible page
  const handleEditSaved = (id: string) => setJustEditedId(id);

  // The list follows the page when the data moved it: a re-sort after an edit, a delete
  useEffect(() => {
    if (current === -1) return;
    if (scrollTargetRef.current === current) return; // a tap's animated scroll already heads there
    listRef.current?.scrollToIndex({ index: current, animated: false });
  }, [current]);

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
    revisionInfo,
    photosByExpense,
    isHistoryOpen,
    setIsHistoryOpen,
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
