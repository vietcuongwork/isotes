import TripCard from "@/features/trips/components/TripCard";
import { EXPO_ROUTER } from "@/navigation/route";
import { motion } from "@/themes/motion";
import { TripCardData } from "@/types/TTrips";
import { useRouter } from "expo-router";
import { ScrollView } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  Keyframe,
  LayoutAnimationConfig,
  LinearTransition,
  ReduceMotion,
  useReducedMotion,
} from "react-native-reanimated";

interface TripsListProps {
  trips: TripCardData[];
}

// DESIGN.md "Row leaves a list": a row shrinks to 0.9 and fades, then the rows
// below close the gap with the spring. Coming back is the reverse
const ROW_MOTION = {
  entering: new Keyframe({
    0: { opacity: 0, transform: [{ scale: 0.9 }] },
    100: { opacity: 1, transform: [{ scale: 1 }] },
  })
    .duration(motion.fadeFast)
    .delay(motion.fadeFast),
  exiting: new Keyframe({
    0: { opacity: 1, transform: [{ scale: 1 }] },
    100: { opacity: 0, transform: [{ scale: 0.9 }] },
  }).duration(motion.fadeFast),
  layout: LinearTransition.springify()
    .duration(motion.spring.duration)
    .dampingRatio(motion.spring.dampingRatio)
    .delay(motion.fadeFast),
};

// Reduce Motion: plain fades, and the rows below move at once
const REDUCED_ROW_MOTION = {
  entering: FadeIn.duration(motion.fadeFast).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(motion.fadeFast).reduceMotion(ReduceMotion.Never),
  layout: undefined,
};

// How a trip leaves and joins a list, on Trips and in the drawer
export function useTripRowMotion() {
  return useReducedMotion() ? REDUCED_ROW_MOTION : ROW_MOTION;
}

export default function TripsList(props: TripsListProps) {
  const router = useRouter();
  const { trips } = props;
  const rowMotion = useTripRowMotion();

  return (
    <ScrollView
      className="flex-1"
      // NOTE - no token for 120 (56 pill + 40 bottom offset + 24 space-6), falling back to pb-[120px]
      contentContainerClassName="gap-space-3 px-space-5 pb-[120px]"
      showsVerticalScrollIndicator={false}
    >
      {/* The cards the list mounts with don't animate in */}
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
