import BackButton from "@/components/BackButton";
import ExpenseDetailPage from "@/features/expenseDetail/components/ExpenseDetailPage";
import PagerPill from "@/features/expenseDetail/components/PagerPill";
import SplitSheet from "@/features/expenseDetail/components/SplitSheet";
import { getPagerState } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import useExpenseDetailScreen from "@/features/expenseDetail/hooks/useExpenseDetailScreen";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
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
  const listRef = useRef<FlatList>(null);

  if (initialIndex === -1) return null; // the hook's effect goes back to trip home

  const current = index ?? initialIndex;
  const pager = getPagerState(current, expenses.length);

  const onLayout = (e: LayoutChangeEvent) =>
    setPageHeight(e.nativeEvent.layout.height);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.y / pageHeight));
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
                  onOpenSplit={() => setIsSplitOpen(true)}
                />
              </View>
            )}
            getItemLayout={(_, i) => ({
              length: pageHeight,
              offset: pageHeight * i,
              index: i,
            })}
            initialScrollIndex={initialIndex}
            snapToInterval={pageHeight}
            disableIntervalMomentum
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            scrollEnabled={expenses.length > 1}
            onMomentumScrollEnd={onMomentumScrollEnd}
          />
        )}
      </View>

      <SplitSheet
        visible={isSplitOpen}
        onClose={() => setIsSplitOpen(false)}
        expense={expenses[current]}
        members={members}
        currency={currency}
      />
    </SafeAreaView>
  );
}
