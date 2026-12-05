import { useEffect, useLayoutEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import { Icon } from "./icon";

/**
 * `select-mark`'s pop: when `selected` turns on, the marker's content scales
 * from `scale.markerFrom` (0.3) to 1 on `spring.pop` (peak about 1.15). Not on
 * mount, not on deselect. Rapid taps retarget it. Reduce Motion: Snap, the
 * content is simply there at full size. Set before paint, so the first frame
 * of a new selection is already small.
 */
export function useMarkerPop(selected: boolean) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const was = useRef(selected);
  useLayoutEffect(() => {
    if (was.current === selected) return;
    was.current = selected;
    cancelAnimation(scale);
    if (!selected || reduceMotion) {
      scale.set(1);
      return;
    }
    scale.set(Motion.scale.markerFrom);
    scale.set(withSpring(1, Motion.spring.pop));
  }, [selected, reduceMotion, scale]);
  useEffect(() => () => cancelAnimation(scale), [scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
}

/**
 * The option row's marker (catalogue `select-mark`): a lavender disc with a
 * white dot for a radio, a lavender square with a tick for a checkbox. The
 * shape is the non-colour cue.
 *
 * The frame, its fill and the dot or tick are always mounted; selection moves
 * only opacity and scale. The fill arrives on the press frame (`dur-instant`).
 * A radio losing its selection snaps off on the same frame; a checkbox
 * deselected un-fills over `dur-fast`, with no pop. (Swapping a rounded view's
 * background after mount squares its corners on Android, so the fill is never
 * a class swap.)
 */
export function SelectMarker({ selected, round }: { selected: boolean; round: boolean }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduceMotion = useReduceMotion();
  const fill = useSharedValue(selected ? 1 : 0);
  const was = useRef(selected);
  useLayoutEffect(() => {
    if (was.current === selected) return;
    was.current = selected;
    cancelAnimation(fill);
    if (selected || round || reduceMotion) {
      fill.set(selected ? 1 : 0);
      return;
    }
    fill.set(withTiming(0, { duration: Motion.duration.fast, easing: Motion.easing.out }));
  }, [selected, round, reduceMotion, fill]);

  useEffect(() => () => cancelAnimation(fill), [fill]);
  const pop = useMarkerPop(selected);
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get() }));

  return (
    <View
      className={cn(
        "h-[20px] w-[20px] items-center justify-center border-[2px] border-border-strong dark:border-border-strong-dark",
        round ? "rounded-pill" : "rounded-[6px]",
      )}
    >
      <Animated.View
        pointerEvents="none"
        className={
          round
            ? "absolute -inset-[2px] items-center justify-center rounded-pill bg-action-face dark:bg-action-face-dark"
            : "absolute -inset-[2px] items-center justify-center rounded-[6px] bg-action-face dark:bg-action-face-dark"
        }
        style={fillStyle}
      >
        <Animated.View style={pop}>
          {round ? (
            <View className="h-[8px] w-[8px] rounded-pill bg-action-on dark:bg-action-on-dark" />
          ) : (
            <Icon name="check" size={14} color={Families.action[scheme].on} />
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}
