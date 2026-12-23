import ConfirmDialog from "@/components/ConfirmDialog";
import SkeletonProvider from "@/components/skeleton/SkeletonProvider";
import ActivityTile from "@/features/insights/components/ActivityTile";
import DayBarsTile from "@/features/insights/components/DayBarsTile";
import InsightsEmpty from "@/features/insights/components/InsightsEmpty";
import InsightsHeader from "@/features/insights/components/InsightsHeader";
import InsightsSkeleton from "@/features/insights/components/InsightsSkeleton";
import OtherCurrencyNote from "@/features/insights/components/OtherCurrencyNote";
import PeopleSharesTile from "@/features/insights/components/PeopleSharesTile";
import SpendPairTiles from "@/features/insights/components/SpendPairTiles";
import SpentSoFarTile from "@/features/insights/components/SpentSoFarTile";
import TrendPlaceholderTile from "@/features/insights/components/TrendPlaceholderTile";
import { buildDayPreview } from "@/features/insights/helpers/buildDayPreview";
import { formatInsightsSubtitle } from "@/features/insights/helpers/formatInsightsSubtitle";
import useInsightsScreen from "@/features/insights/hooks/useInsightsScreen";
import { buildShareCard } from "@/features/insights/shareCard/helpers/buildShareCard";
import { useShareInsightsImage } from "@/features/insights/shareCard/hooks/useShareInsightsImage";
import { EXPO_ROUTER } from "@/navigation/route";
import { useTripDrawerStore } from "@/stores/useTripDrawerStore";
import { colors } from "@/themes/color";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Menu } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function InsightsScreen() {
  const openDrawer = useTripDrawerStore((state) => state.open);
  const { trip, view, expenses, members, today } = useInsightsScreen();
  // The hook runs before `trip` loads, so it takes an empty id until then
  const { ready, building, failed, share, dismissFailure } =
    useShareInsightsImage({
      tripId: trip?.id ?? "",
      buildModel: () => {
        if (!trip || !view || view.kind === "empty") {
          throw new Error("InsightsScreen: nothing to share yet");
        }
        return buildShareCard({
          view,
          tripName: trip.name,
          subtitle: formatInsightsSubtitle({
            tripName: trip.name,
            view,
            now: new Date(),
          }),
          currency: trip.currency,
          expenseCount: expenses.length,
        });
      },
    });
  // StatusBar props merge in mount order, so dark text renders only while
  // this tab is on top, as on Expenses
  const isFocused = useIsFocused();

  // Expenses is a sibling tab: navigate switches to it with the params, and
  // Expenses scrolls to the day (and the expense) once, then clears them
  const openExpensesAt = (focus: { day: string; expenseId?: string }) => {
    if (!trip) return;
    router.navigate(EXPO_ROUTER.EXPENSE(trip.id, focus));
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-ink-50">
      {isFocused && <StatusBar style="dark" />}

      {/* Menu row, copied from Expenses */}
      {/* design: diverges, see CANVASES.md "Divergences" */}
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

      <ScrollView
        // NOTE - no token for 120 (64 tab bar + 32 bottom offset + 24 space-6), falling back to pb-[120px]
        contentContainerClassName="gap-space-6 px-space-5 pb-[120px]"
        showsVerticalScrollIndicator={false}
      >
        {trip && view ? (
          <>
            <InsightsHeader
              subtitle={formatInsightsSubtitle({
                tripName: trip.name,
                view,
                now: new Date(),
              })}
              share={
                view.kind !== "empty" && ready
                  ? { onPress: share, building }
                  : null
              }
            />
            {view.kind === "empty" && <InsightsEmpty />}
            {view.kind === "oneDay" && (
              <>
                <TrendPlaceholderTile />
                <SpentSoFarTile
                  total={view.series.total}
                  biggest={view.biggest}
                  currency={trip.currency}
                  onPress={() =>
                    openExpensesAt({
                      day: view.biggest.date,
                      expenseId: view.biggest.id,
                    })
                  }
                />
              </>
            )}
            {view.kind === "days" && (
              <>
                <DayBarsTile
                  series={view.series}
                  today={today}
                  currency={trip.currency}
                  onPressDay={(day) => openExpensesAt({ day })}
                  getDayPreview={(dateId) =>
                    buildDayPreview({
                      dateId,
                      expenses,
                      members,
                      average: view.series.average,
                      currency: trip.currency,
                    })
                  }
                />
                <SpendPairTiles
                  series={view.series}
                  biggest={view.biggest}
                  currency={trip.currency}
                  onPressBiggest={() =>
                    openExpensesAt({
                      day: view.biggest.date,
                      expenseId: view.biggest.id,
                    })
                  }
                />
              </>
            )}
            {/* Under the Per day and Biggest tiles */}
            {view.kind !== "empty" && view.otherCurrencies && (
              <OtherCurrencyNote
                otherCurrencies={view.otherCurrencies}
                currency={trip.currency}
              />
            )}
            {view.kind !== "empty" && (
              <ActivityTile
                total={view.series.total}
                rows={view.activities.rows}
                more={view.activities.more}
                currency={trip.currency}
                onActivityPress={(activityId) =>
                  router.push(
                    EXPO_ROUTER.ACTIVITY_EXPENSES(trip.id, activityId),
                  )
                }
              />
            )}
            {view.kind !== "empty" && (
              <PeopleSharesTile
                people={view.people}
                currency={trip.currency}
                onPressPerson={(memberId) =>
                  router.push(EXPO_ROUTER.PERSON(trip.id, memberId))
                }
              />
            )}
          </>
        ) : (
          // First read only: the trip name and every tile wait on a read, so
          // all of them are bars. A refetch keeps the last trip and view.
          <SkeletonProvider>
            <InsightsHeader subtitle={null} share={null} />
            <InsightsSkeleton />
          </SkeletonProvider>
        )}
      </ScrollView>

      {failed && (
        <ConfirmDialog
          variant="failure"
          title="Couldn't make the image"
          body="Something went wrong drawing the card. Your trip is unchanged."
          cancelLabel="Close"
          actLabel="Try again"
          onCancel={dismissFailure}
          onAct={() => {
            dismissFailure();
            share();
          }}
        />
      )}
    </SafeAreaView>
  );
}
