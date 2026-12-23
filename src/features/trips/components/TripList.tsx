import TripCard from "@/features/trips/components/TripCard";
import { useTripRowMotion } from "@/features/trips/hooks/useTripRowMotion";
import { EXPO_ROUTER } from "@/navigation/route";
import { TripCardData } from "@/types/TTrips";
import { useRouter } from "expo-router";
import { ScrollView } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";

interface TripsListProps {
  trips: TripCardData[];
}

export default function TripsList(props: TripsListProps) {
  const router = useRouter();
  const { trips } = props;
  const rowMotion = useTripRowMotion();

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-space-3 px-space-5 pb-[120px]"
      showsVerticalScrollIndicator={false}
    >
      <LayoutAnimationConfig skipEntering>
        {trips.map((data) => (
          <Animated.View key={data.trip.id} {...rowMotion}>
            <TripCard
              data={data}
              onPress={() => router.push(EXPO_ROUTER.EXPENSE(data.trip.id))}
            />
          </Animated.View>
        ))}
      </LayoutAnimationConfig>
    </ScrollView>
  );
}
