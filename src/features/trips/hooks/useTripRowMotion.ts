import { motion } from "@/themes/motion";
import {
  FadeIn,
  FadeOut,
  Keyframe,
  LinearTransition,
  ReduceMotion,
  useReducedMotion,
} from "react-native-reanimated";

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
