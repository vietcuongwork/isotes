import BackButton from "@/components/BackButton";
import ExpenseDetailPage from "@/features/expenseDetail/components/ExpenseDetailPage";
import { getPagerState } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import useExpenseDetailScreen from "@/features/expenseDetail/hooks/useExpenseDetailScreen";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ExpenseDetailScreen() {
  const { expenses, members, currency, ownerId, initialIndex } =
    useExpenseDetailScreen();

  if (initialIndex === -1) return null; // the hook's effect goes back to trip home

  const pager = getPagerState(initialIndex, expenses.length);

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-space-5 pt-space-2">
        <BackButton onPress={() => router.back()} />
        <Text className="text-ink-500 text-label">{pager.label}</Text>
      </View>

      <ExpenseDetailPage
        expense={expenses[initialIndex]}
        members={members}
        currency={currency}
        ownerId={ownerId}
      />
    </SafeAreaView>
  );
}
