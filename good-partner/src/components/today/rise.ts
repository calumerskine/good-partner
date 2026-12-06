import {
  withDelay,
  withTiming,
  type EntryExitAnimationFunction,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { TodayMotion } from "./motion";

/** Rises `distance` and fades in over `ms`, ease-out, after `delay` (ledge.css `riseIn`). Reanimated lands it at once
 *  under Reduce Motion. */
export function riseIn(
  delay: number,
  ms: number = TodayMotion.head.ms,
  distance: number = Motion.distance.rise,
): EntryExitAnimationFunction {
  return () => {
    "worklet";
    const timing = { duration: ms, easing: Motion.easing.out };
    return {
      initialValues: { opacity: 0, transform: [{ translateY: distance }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, timing)),
        transform: [{ translateY: withDelay(delay, withTiming(0, timing)) }],
      },
    };
  };
}

/** A swapped card going back toward the corner: the deal's flight reversed, shrinking and turning, ease-in. */
export const toCorner: EntryExitAnimationFunction = () => {
  "worklet";
  const s = TodayMotion.swapOut;
  const timing = { duration: s.ms, easing: Motion.easing.in };
  return {
    initialValues: {
      opacity: 1,
      transform: [
        { translateX: 0 },
        { translateY: 0 },
        { scale: 1 },
        { rotate: "0deg" },
      ],
    },
    animations: {
      opacity: withDelay(
        s.ms * 0.4,
        withTiming(0, { duration: s.ms * 0.6, easing: Motion.easing.in }),
      ),
      transform: [
        { translateX: withTiming(s.x, timing) },
        { translateY: withTiming(s.y, timing) },
        { scale: withTiming(s.scale, timing) },
        { rotate: withTiming(`${s.turn}deg`, timing) },
      ],
    },
  };
};

/** Done's blocks leaving for One more today: a fade and a short drop, ease-in. */
export const dropAway: EntryExitAnimationFunction = () => {
  "worklet";
  const o = TodayMotion.oneMoreOut;
  const timing = { duration: o.ms, easing: Motion.easing.in };
  return {
    initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
    animations: {
      opacity: withTiming(0, timing),
      transform: [{ translateY: withTiming(o.y, timing) }],
    },
  };
};
