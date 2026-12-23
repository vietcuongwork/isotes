import Raven from "@/components/Raven";
import { Text, View } from "react-native";
import Animated, { FadeInUp, useReducedMotion } from "react-native-reanimated";

interface AllSquareCardProps {
  paymentCount: number;
  celebrate: boolean;
}

const RAVEN_DROP = FadeInUp.duration(400).withInitialValues({
  opacity: 0,
  transform: [{ translateY: -12 }],
});

function getSettledLine(paymentCount: number): string {
  if (paymentCount === 0) return "Nothing left to settle.";
  const noun = paymentCount === 1 ? "payment" : "payments";
  return `${paymentCount} ${noun} recorded. Nothing left to settle.`;
}

export default function AllSquareCard(props: AllSquareCardProps) {
  const { paymentCount, celebrate } = props;
  const reduceMotion = useReducedMotion();

  return (
    <View className="items-center gap-space-2 rounded-lg bg-shine-100 p-space-6 shadow-card">
      {celebrate ? (
        <Animated.View
          testID="coin-raven-celebrate"
          entering={reduceMotion ? undefined : RAVEN_DROP}
        >
          <Raven pose="happy" height={96} />
        </Animated.View>
      ) : (
        <Raven pose="happy" height={96} />
      )}
      <Text className="text-ink-900 text-heading">All square</Text>
      <Text className="text-ink-700 text-caption">
        {getSettledLine(paymentCount)}
      </Text>
    </View>
  );
}
