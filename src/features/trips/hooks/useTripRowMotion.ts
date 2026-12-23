import { motion } from "@/themes/motion";
import {
  FadeIn,
  FadeOut,
  Keyframe,
  LinearTransition,
  ReduceMotion,
  useReducedMotion,
} from "react-native-reanimated";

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

const REDUCED_ROW_MOTION = {
  entering: FadeIn.duration(motion.fadeFast).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(motion.fadeFast).reduceMotion(ReduceMotion.Never),
  layout: undefined,
};

export function useTripRowMotion() {
  return useReducedMotion() ? REDUCED_ROW_MOTION : ROW_MOTION;
}
