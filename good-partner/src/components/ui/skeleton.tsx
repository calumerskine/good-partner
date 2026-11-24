import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { cn } from "@/utils/cn";

/**
 * A block in `canvas-subtle`, shaped by the caller like the thing it stands
 * in for. Hidden from the screen reader; the screen announces its own loading.
 * Pulses only as part of a `SkeletonGroup`.
 */
export function Skeleton({ className }: { className: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn(
        "rounded-[12px] bg-canvas-subtle dark:bg-canvas-subtle-dark",
        className,
      )}
    />
  );
}

/**
 * `skeleton-pulse`, the app's only idle loop. For the first `delay.spinner`
 * the group is paper (opacity 0), so a fast load never flashes a skeleton;
 * then the whole group breathes 1 → `alpha.skeletonLow` → 1 over
 * `duration.skeleton`, ease-in-out, as one unit. It never outlives the load:
 * unmounting cancels it. Reduce Motion: Static, held at full opacity.
 */
export function SkeletonGroup({
  label,
  className,
  children,
}: {
  /** What the screen reader hears for the whole group: "Loading". */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(0);
  useEffect(() => {
    const leg = Motion.duration.skeleton / 2;
    const easing = Motion.easing.inOut;
    opacity.set(
      withDelay(
        Motion.delay.spinner,
        reduceMotion
          ? withTiming(1, { duration: Motion.duration.instant })
          : withSequence(
              withTiming(1, { duration: Motion.duration.instant }),
              withRepeat(
                withSequence(
                  withTiming(Motion.alpha.skeletonLow, { duration: leg, easing }),
                  withTiming(1, { duration: leg, easing }),
                ),
                -1,
              ),
            ),
      ),
    );
    return () => cancelAnimation(opacity);
  }, [reduceMotion, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View accessible accessibilityLabel={label} className={className} style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * The hand-off from a skeleton to what it stood for: the content fades in over
 * `dur-fast` (catalogue `skeleton-pulse`, "cross-fades to content"). Only when
 * a skeleton was actually on screen — pass `after` as whether this render
 * follows a load. Reduce Motion: Reanimated lands it at once.
 */
export function AfterSkeleton({ after, children }: { after: boolean; children: ReactNode }) {
  return (
    <Animated.View
      className="flex-1"
      entering={after ? FadeIn.duration(Motion.duration.fast) : undefined}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Whether what is drawn now replaces a skeleton: a load has been seen and is
 * over. Feed it to an `AfterSkeleton` that stays mounted across every
 * non-loading state, so the content fades in once, when the skeleton gives
 * way, and never again on a later change of state.
 */
export function useLoadHandoff(loading: boolean): boolean {
  const [seen, setSeen] = useState(loading);
  // Render-phase latch: the render that shows the skeleton arms the hand-off.
  if (loading && !seen) setSeen(true);
  return seen && !loading;
}
