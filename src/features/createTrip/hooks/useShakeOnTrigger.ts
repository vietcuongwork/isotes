import { useEffect, useEffectEvent } from "react";
import {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export function useShakeOnTrigger(
  trigger: number | undefined,
  hasError: boolean,
) {
  const translateX = useSharedValue(0);

  const shakeIfError = useEffectEvent(() => {
    if (!hasError) return;
    translateX.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-4, { duration: 50 }),
      withTiming(4, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  });

  useEffect(() => {
    shakeIfError();
  }, [trigger]);

  return useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));
}
