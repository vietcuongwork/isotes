import FloatingTabBar from "@/components/tabbar/FloatingTabBar";
import { upsertTripVisit } from "@/db/tripVisits";
import TripDrawer from "@/features/trips/components/TripDrawer";
import { useTripDrawerStore } from "@/stores/useTripDrawerStore";
import { Tabs, useLocalSearchParams } from "expo-router";
import { ChartNoAxesColumn, ReceiptText, Scale } from "lucide-react-native";
import { useEffect } from "react";

export default function TabLayout() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const closeDrawer = useTripDrawerStore((state) => state.close);

  useEffect(() => {
    return () => closeDrawer();
  }, [closeDrawer]);

  useEffect(() => {
    upsertTripVisit(tripId).catch((error) => {
      if (__DEV__) console.warn("[trip-visits] write failed", error);
    });
  }, [tripId]);

  return (
    <>
      <Tabs
        initialRouteName="expense"
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen
          name="expense"
          options={{
            title: "Expenses",
            tabBarIcon: ({ color, size }) => (
              <ReceiptText color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="balance"
          options={{
            title: "Balance",
            tabBarIcon: ({ color, size }) => (
              <Scale color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="insights"
          options={{
            title: "Insights",
            tabBarIcon: ({ color, size }) => (
              <ChartNoAxesColumn color={color} size={size} />
            ),
          }}
        />
      </Tabs>
      <TripDrawer />
    </>
  );
}
