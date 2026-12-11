import BackButton from "@/components/BackButton";
import ConfirmDialog from "@/components/ConfirmDialog";
import PrimaryButton from "@/components/PrimaryButton";
import { getExpenseTitle } from "@/domain/expenseTitle";
import AddExpenseBottomSheet from "@/features/addExpense/components/AddExpenseBottomSheet";
import EditHistorySheet from "@/features/expenseDetail/editHistory/components/EditHistorySheet";
import ExpenseDetailPage from "@/features/expenseDetail/components/ExpenseDetailPage";
import PagerPill from "@/features/expenseDetail/components/PagerPill";
import SplitSheet from "@/features/expenseDetail/components/SplitSheet";
import useExpenseDetailScreen from "@/features/expenseDetail/hooks/useExpenseDetailScreen";
import { colors } from "@/themes/color";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import { formatDisplayAmount } from "@/utils/currency";
import { router } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// A stable empty list, so a page without photos keeps the same prop between renders
const NO_PHOTOS: ExpensePhoto[] = [];

export default function ExpenseDetailScreen() {
  const {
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
    revisionCounts,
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
  } = useExpenseDetailScreen();

  if (isMissing) return null;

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
                  editCount={revisionCounts.get(item.id) ?? 0}
                  onOpenHistory={() => setIsHistoryOpen(true)}
                  photos={photosByExpense.get(item.id) ?? NO_PHOTOS}
                  pageHeight={pageHeight}
                />
              </View>
            )}
            getItemLayout={(_, i) => ({
              length: pageHeight,
              offset: pageHeight * i,
              index: i,
            })}
            initialScrollIndex={listStartIndex}
            snapToInterval={pageHeight}
            disableIntervalMomentum
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            scrollEnabled={expenses.length > 1}
            onMomentumScrollEnd={onMomentumScrollEnd}
            onScrollBeginDrag={onScrollBeginDrag}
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
        <EditHistorySheet
          visible={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          expense={currentExpense}
          members={members}
          currency={currency}
        />
      )}

      {currentExpense && (
        <AddExpenseBottomSheet
          visible={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          mode={{
            kind: "edit",
            expense: currentExpense,
            onSaved: handleEditSaved,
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
