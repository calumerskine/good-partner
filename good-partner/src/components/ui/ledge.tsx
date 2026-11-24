import { useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Depth, Radii } from "@/theme";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";
import type { FamilyName } from "@/utils/theme/family";
import {
  ledgeClasses,
  ledgeOffset,
  type LedgeTone,
} from "@/utils/theme/ledge-state";

export type LedgeProps = {
  children: React.ReactNode;
  /** Default `neutral`. */
  family?: FamilyName;
  /** Default `soft`. */
  tone?: LedgeTone;
  /** Slab height. Default `control` (6). */
  depth?: "sm" | "control" | "card";
  /** Default `card` (16). */
  radius?: "tile" | "card" | "sheet" | "button" | "pill";
  /** Omitted → a static piece: flat, no slab, no travel, no role. */
  onPress?: () => void;
  onPressIn?: () => void;
  /** Lavender frame and slab; the face keeps its colour and stays raised. */
  selected?: boolean;
  /** Half opacity, but still travels and fires `onPress` — the press runs
   *  validation that explains itself. No haptic on the press frame. */
  dimmed?: boolean;
  /** Half opacity, no travel, no haptic, no press. */
  disabled?: boolean;
  /** Fires on press-in, on the same frame the face starts to travel. Default `tap`. */
  haptic?: "tap" | "select" | "press" | "none";
  /** On the outer piece (margins, width, flex). */
  className?: string;
  /** On the face (padding, layout of the children). */
  faceClassName?: string;
  /** On the slab, to recolour it where the family's own would not read (an icon
   *  button on the navy ground). Most pieces never need it. */
  slabClassName?: string;
  accessibilityRole?: "button" | "radio" | "checkbox" | "link" | "tab";
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean };
  accessibilityLabel?: string;
  testID?: string;
};

/** The face's outline and the lit edge are both this wide. */
const EDGE = 2;
/** Smallest touch target, in points, on either axis. */
const MIN_TARGET = 44;

/**
 * The press primitive — catalogue `ledge-press`. A face on a slab: touch-down
 * pushes the face into the slab, release springs it back. Every pressable
 * piece in the app (buttons, options, pills, tiles, the dealt card) is one of
 * these; no screen re-implements the travel.
 *
 * Without `onPress` it is a static piece: the same face and outline lying
 * flat, with no slab — a slab means it presses (spec §1.4).
 */
export function Ledge(props: LedgeProps) {
  if (!props.onPress) return <StaticLedge {...props} />;
  return <PressableLedge {...props} onPress={props.onPress} />;
}

/** The face's outline and lit edge are the same on a static and a pressable piece. */
function LitEdge({ radius }: { radius: number }) {
  return (
    <View
      pointerEvents="none"
      className="border-lit dark:border-lit-dark"
      // Fills the face's inner box with only a top border, so the edge follows
      // the inner curve and tapers at the corners like an inset highlight.
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderTopWidth: EDGE,
        borderRadius: Math.max(0, radius - EDGE),
      }}
    />
  );
}

function StaticLedge({
  children,
  family = "neutral",
  tone = "soft",
  radius = "card",
  selected = false,
  dimmed = false,
  disabled = false,
  className,
  faceClassName,
  accessibilityLabel,
  testID,
}: LedgeProps) {
  const classes = ledgeClasses({ family, tone, selected });
  const r = Radii[radius];
  return (
    <View
      className={cn((dimmed || disabled) && "opacity-50", className)}
      needsOffscreenAlphaCompositing={dimmed || disabled}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <View
        className={cn(classes.face, classes.outline, faceClassName)}
        style={{ borderRadius: r, borderWidth: EDGE, flexGrow: 1 }}
      >
        <LitEdge radius={r} />
        {children}
      </View>
    </View>
  );
}

function PressableLedge({
  children,
  family = "neutral",
  tone = "soft",
  depth = "control",
  radius = "card",
  onPress,
  onPressIn,
  selected = false,
  dimmed = false,
  disabled = false,
  haptic = "tap",
  className,
  faceClassName,
  slabClassName,
  accessibilityRole = "button",
  accessibilityState,
  accessibilityLabel,
  testID,
}: LedgeProps & { onPress: () => void }) {
  const reduceMotion = useReduceMotion();
  const offset = useSharedValue(0);
  // Touch-down time, so the release can hold the face down for at least
  // `holdPressMin` — a quick tap still shows the travel.
  const pressedAt = useSharedValue(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));

  const classes = ledgeClasses({ family, tone, selected });
  const d = Depth[depth];
  const r = Radii[radius];

  // Grow the hit area to 44 × 44 around a smaller drawn piece. Zero until laid
  // out, and zero on an axis that already reaches 44.
  const slop = (extent: number) =>
    extent > 0 ? Math.max(0, Math.ceil((MIN_TARGET - extent) / 2)) : 0;
  const hitSlop = {
    top: slop(size.height),
    bottom: slop(size.height),
    left: slop(size.width),
    right: slop(size.width),
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };

  // Not wrapped in useCallback: a handler that writes a shared value must not
  // be memoised by the React Compiler (see the note in `pill.tsx`).
  const handlePressIn = () => {
    pressedAt.set(Date.now());
    const to = ledgeOffset({ pressed: true, disabled, depth: d });
    // A new touch during a release replaces the spring and travels on from
    // wherever the face is.
    offset.set(
      reduceMotion
        ? to
        : withTiming(to, {
            duration: Motion.duration.press,
            easing: Motion.easing.out,
          }),
    );
    if (!dimmed && haptic !== "none") haptics[haptic]();
    onPressIn?.();
  };

  // Also the drag-off and scroll-steal path: the face returns, `onPress` never fires.
  const handlePressOut = () => {
    const to = ledgeOffset({ pressed: false, disabled, depth: d });
    const held = Date.now() - pressedAt.get();
    const wait = Math.max(0, Motion.delay.holdPressMin - held);
    // Reduce Motion is a snap, but still after the hold, or a quick tap would
    // go down and up inside one frame. `Never` keeps Reanimated from skipping
    // the hold along with the animation.
    offset.set(
      reduceMotion
        ? withDelay(
            wait,
            withTiming(to, {
              duration: Motion.duration.instant,
              reduceMotion: ReduceMotion.Never,
            }),
            ReduceMotion.Never,
          )
        : withDelay(wait, withSpring(to, Motion.spring.bounce)),
    );
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      hitSlop={hitSlop}
      onLayout={onLayout}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ ...accessibilityState, disabled }}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      needsOffscreenAlphaCompositing={dimmed || disabled}
      className={cn((dimmed || disabled) && "opacity-50", className)}
      style={{ paddingBottom: d }}
    >
      <View
        pointerEvents="none"
        className={cn(classes.slab, slabClassName)}
        style={{
          position: "absolute",
          top: d,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: r,
        }}
      />
      <Animated.View
        className={cn(classes.face, classes.outline, faceClassName)}
        // `flexGrow`: a piece stretched by its row (a taller sibling) grows its
        // face, not its slab — the slab only ever shows `depth`.
        style={[{ borderRadius: r, borderWidth: EDGE, flexGrow: 1 }, faceStyle]}
      >
        <LitEdge radius={r} />
        {children}
      </Animated.View>
    </Pressable>
  );
}
