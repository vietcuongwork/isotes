import BackButton from "@/components/BackButton";
import ActivityExpensesEmpty from "@/features/expenses/components/ActivityExpensesEmpty";
import ExpenseDayCard from "@/features/expenses/components/ExpenseDayCard";
import { ActivityExpensesView } from "@/features/expenses/helpers/buildActivityExpensesView";
import useActivityExpensesScreen from "@/features/expenses/hooks/useActivityExpensesScreen";
import { router } from "expo-router";
import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function DaySeparator() {
  return <View className="h-space-5" />;
}

// People's display title, with "expenses" in ink-400; an unknown id reads "Expenses"
function ActivityExpensesHeader(props: { view: ActivityExpensesView }) {
  const { view } = props;
  return (
    <View className="gap-space-2 pb-space-6">
      <Text accessibilityRole="header" className="text-ink-900 text-display">
        {view.activityLabel === null ? (
          "Expenses"
        ) : (
          <>
            {view.activityLabel} <Text className="text-ink-400">expenses</Text>
          </>
        )}
      </Text>
      {view.kind === "list" && (
        <Text className="text-ink-500 text-body">{view.caption}</Text>
      )}
    </View>
  );
}

export default function ActivityExpensesScreen() {
  const { trip, members, viewerMemberId, view } = useActivityExpensesScreen();
  const now = new Date();

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      {/* Back */}
      <View className="px-space-5 pt-space-2">
        <BackButton onPress={() => router.back()} />
      </View>

      {/* Waits for the trip, so the empty state can't flash while loading */}
      {trip && view && (
        <FlatList
          data={view.kind === "list" ? view.days : []}
          keyExtractor={(day) => day.dateId}
          renderItem={({ item: day }) => (
            <ExpenseDayCard
              day={day}
              members={members}
              viewerMemberId={viewerMemberId}
              currency={trip.currency}
              now={now}
            />
          )}
          ListHeaderComponent={<ActivityExpensesHeader view={view} />}
          ListEmptyComponent={
            view.kind === "empty" ? (
              <ActivityExpensesEmpty
                heading={view.heading}
                caption={view.caption}
              />
            ) : null
          }
          ItemSeparatorComponent={DaySeparator}
          contentContainerClassName="px-space-5 pb-space-8 pt-space-6"
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}
