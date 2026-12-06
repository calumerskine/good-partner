import { useEffect, useRef, useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { OnNavyProvider, useOnNavy } from "@/components/ui/navy";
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
  /** Fires on release, drag-off and scroll-steal alike (a stepper's hold ends on it). */
  onPressOut?: () => void;
  /** Draws a pressable piece's slab and outline but takes no press: no travel,
   *  no haptic, no role. The one sanctioned break of "a slab means it presses":
   *  Today's header tiles, every one drawn as a piece (round 2 §1.2). Ignored
   *  when `onPress` is given. */
  inert?: boolean;
  /** Lavender frame and slab; the face keeps its colour and stays raised. */
  selected?: boolean;
  /** Half opacity, but still travels and fires `onPress` — the press runs
   *  validation that explains itself. No haptic on the press frame. */
  dimmed?: boolean;
  /** Half opacity, no travel, no haptic, no press. */
  disabled?: boolean;
  /** Whether the piece is drawn at half opacity. Default `dimmed || disabled`.
   *  A loading button holds its face like a disabled one but is not dimmed. */
  faded?: boolean;
  /** Fires on press-in, on the same frame the face starts to travel. Default `tap`. */
  haptic?: "tap" | "select" | "press" | "none";
  /** The face is navy (recoloured through `faceClassName`): what it holds keeps
   *  the on-navy context, so text reads as navy ink and tokens wear the rim.
   *  Default `false`: a Ledge face is its own light surface and ends the
   *  context it stands in. */
  onNavy?: boolean;
  /** The face keeps its content height instead of growing to fill the piece.
   *  Set it on a piece that is `self-start` / `items-start`, or that sits in a
   *  wrapping row: there the default `flexGrow` on the face makes Yoga blow the
   *  first line up to several times its height (observed on iOS, a Pill in a
   *  `flex-row flex-wrap`). The cost is that a piece stretched by a taller
   *  sibling shows more than `depth` of slab, so use it only where the pieces
   *  are the same height. */
  fit?: boolean;
  /** On the outer piece (margins, width, flex). */
  className?: string;
  /** On the face (padding, layout of the children). */
  faceClassName?: string;
  /** On the slab, to recolour it where the family's own would not read (an icon
   *  button on the navy ground). Most pieces never need it. */
  slabClassName?: string;
  accessibilityRole?: "button" | "radio" | "checkbox" | "link" | "tab";
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean; busy?: boolean };
  accessibilityLabel?: string;
  /** What pressing it does, when the label alone does not say (pressable only). */
  accessibilityHint?: string;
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
 * **Layout rule.** The face has `flexGrow: 1`, so a piece stretched by its row
 * grows its face, not its slab. The same grow breaks a wrapping row when a
 * piece is `self-start` or the row is `items-start`: the line renders at a
 * multiple of its height. Either size the piece with width classes and leave
 * the alignment alone, or pass `fit`, which drops the grow.
 *
 * The face is a surface of its own, so it resets the on-navy context: text
 * inside a neutral or soft piece on a `NavyScreen` reads as ink on a light
 * face, not as the navy ink. A face recoloured navy passes `onNavy` to keep it.
 *
 * Without `onPress` it is a static piece: the same face and outline lying
 * flat, with no slab — a slab means it presses (spec §1.4).
 */
export function Ledge(props: LedgeProps) {
  if (!props.onPress && props.inert) return <InertLedge {...props} />;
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
  fit = false,
  onNavy = false,
  className,
  faceClassName,
  accessibilityLabel,
  testID,
}: LedgeProps) {
  // Read before the face resets the context below: a light face stood on the
  // navy ground is lifted in dark (see `ledgeClasses`).
  const standsOnNavy = useOnNavy();
  const classes = ledgeClasses({ family, tone, selected, raised: standsOnNavy && !onNavy });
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
        style={{ borderRadius: r, borderWidth: EDGE, flexGrow: fit ? 0 : 1 }}
      >
        <LitEdge radius={r} />
        <OnNavyProvider value={onNavy}>{children}</OnNavyProvider>
      </View>
    </View>
  );
}

/** A piece at rest on its slab that never presses (`inert`): the pressable
 *  piece's drawing, with no Pressable, no travel and no role. */
function InertLedge({
  children,
  family = "neutral",
  tone = "soft",
  depth = "control",
  radius = "card",
  selected = false,
  fit = false,
  onNavy = false,
  className,
  faceClassName,
  slabClassName,
  accessibilityLabel,
  testID,
}: LedgeProps) {
  const standsOnNavy = useOnNavy();
  const classes = ledgeClasses({ family, tone, selected, raised: standsOnNavy && !onNavy });
  const d = Depth[depth];
  const r = Radii[radius];
  return (
    <View className={className} accessibilityLabel={accessibilityLabel} testID={testID}>
      <View style={{ flexGrow: fit ? 0 : 1, paddingBottom: d }}>
        <View
          pointerEvents="none"
          className={cn(classes.slab, slabClassName)}
          style={{ position: "absolute", top: d, left: 0, right: 0, bottom: 0, borderRadius: r }}
        />
        <View
          className={cn(classes.face, classes.outline, faceClassName)}
          style={{ borderRadius: r, borderWidth: EDGE, flexGrow: fit ? 0 : 1 }}
        >
          <LitEdge radius={r} />
          <OnNavyProvider value={onNavy}>{children}</OnNavyProvider>
        </View>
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
  onPressOut,
  selected = false,
  dimmed = false,
  disabled = false,
  faded = dimmed || disabled,
  haptic = "tap",
  fit = false,
  onNavy = false,
  className,
  faceClassName,
  slabClassName,
  accessibilityRole = "button",
  accessibilityState,
  accessibilityLabel,
  accessibilityHint,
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

  // `button-enable`: half opacity to full over `dur-fast`, ease-out, when a
  // required answer becomes valid, and back if it is cleared. The press works
  // from the frame `dimmed` clears; only the look follows. Reduce Motion: Snap.
  const opacity = useSharedValue(faded ? 0.5 : 1);
  const wasFaded = useRef(faded);
  useEffect(() => {
    if (wasFaded.current === faded) return;
    wasFaded.current = faded;
    cancelAnimation(opacity);
    const to = faded ? 0.5 : 1;
    opacity.set(
      reduceMotion
        ? to
        : withTiming(to, { duration: Motion.duration.fast, easing: Motion.easing.out }),
    );
  }, [faded, reduceMotion, opacity]);
  const pieceStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  // Gone mid-press or mid-fade: nothing keeps running on the UI thread.
  useEffect(
    () => () => {
      cancelAnimation(offset);
      cancelAnimation(opacity);
    },
    [offset, opacity],
  );

  // Read before the face resets the context below: a light face stood on the
  // navy ground is lifted in dark (see `ledgeClasses`).
  const standsOnNavy = useOnNavy();
  const classes = ledgeClasses({ family, tone, selected, raised: standsOnNavy && !onNavy });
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
    onPressOut?.();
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
      accessibilityHint={accessibilityHint}
      testID={testID}
      className={className}
    >
      {/* The slab and the face fade as one: composited offscreen while faded,
          so the slab never shows through a half-transparent face. */}
      <Animated.View
        needsOffscreenAlphaCompositing={faded}
        style={[{ flexGrow: fit ? 0 : 1, paddingBottom: d }, pieceStyle]}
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
        style={[{ borderRadius: r, borderWidth: EDGE, flexGrow: fit ? 0 : 1 }, faceStyle]}
      >
        <LitEdge radius={r} />
        <OnNavyProvider value={onNavy}>{children}</OnNavyProvider>
      </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
