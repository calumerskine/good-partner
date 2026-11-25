/**
 * __DEV__ slow motion for comparing moves frame by frame against the
 * reference (`table-flow` and the rest of `effects-table.js`). A chip beside
 * the "UI" chip cycles 1× → ¼× → ⅒×; while slowed it stays on screen, so a
 * screen recording carries its own speed.
 *
 * It slows Reanimated's clock itself rather than the app's moments: on the UI
 * runtime, the frame timestamp (`__nativeRequestAnimationFrame`, and
 * `__flushAnimationFrame` for events) and `_getAnimationTimestamp` are both
 * mapped through one virtual clock. Every clip (`useClip`), `withTiming`,
 * `withSpring` and frame callback reads one of those two, so they all slow
 * together and nothing in the app changes. Installed on the first tap only.
 *
 * Not slowed: JS-thread timers (`setTimeout` — the 350 ms auto-advance after a
 * single pick), and native animations.
 */
import { useSyncExternalStore } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import Animated, { makeMutable, useAnimatedProps } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnUI } from "react-native-worklets";
import { ThemedText } from "@/components/themed-text";

/**
 * The clock of the clip that ran last (`useClip` writes it every frame in
 * __DEV__), drawn beside the chip while slowed: each recorded frame carries
 * the moment's own time, so it lines up with the reference's timeline
 * whatever the real speed was.
 */
export const DEV_CLIP_T = makeMutable(0);

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const SPEEDS = [1, 0.25, 0.1] as const;
const LABELS = ["1×", "¼×", "⅒×"] as const;

let index = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/**
 * The frame timestamp (vsync) and `_getAnimationTimestamp` (now) are two
 * readings of one clock taken at different moments, so each keeps its own
 * anchor: sharing one would let a late "now" drag every later frame forward.
 */
type Anchor = { r0: number; v0: number; last: number };
type Clock = {
  speed: number;
  frame: Anchor;
  now: Anchor;
  map: (a: Anchor, real: number) => number;
  read: () => number;
};

type TimeGlobals = {
  __gpTimeScale?: Clock;
  __nativeRequestAnimationFrame: (cb: (ts: number) => void) => void;
  __flushAnimationFrame?: (ts: number) => void;
  _getAnimationTimestamp?: () => number;
};

function setUiSpeed(speed: number) {
  "worklet";
  const g = globalThis as unknown as TimeGlobals;
  if (g.__gpTimeScale === undefined) {
    const nativeRaf = g.__nativeRequestAnimationFrame;
    const nativeFlush = g.__flushAnimationFrame;
    const nativeNow = g._getAnimationTimestamp ?? (() => performance.now());
    const start = nativeNow();
    const clock: Clock = {
      speed: 1,
      frame: { r0: start, v0: start, last: start },
      now: { r0: start, v0: start, last: start },
      map: (a, real) => {
        const v = a.v0 + (real - a.r0) * clock.speed;
        if (v > a.last) a.last = v;
        return a.last;
      },
      read: nativeNow,
    };
    g.__gpTimeScale = clock;
    // `nativeFlushQueue` asks for its next frame through this global each
    // frame, so the wrapper takes over from the next frame on.
    g.__nativeRequestAnimationFrame = (cb) =>
      nativeRaf((ts) => cb(clock.map(clock.frame, ts)));
    if (nativeFlush) g.__flushAnimationFrame = (ts) => nativeFlush(clock.map(clock.now, ts));
    g._getAnimationTimestamp = () => clock.map(clock.now, nativeNow());
  }
  const clock = g.__gpTimeScale;
  const real = clock.read();
  // Re-anchor both at their current virtual time, so neither jumps.
  for (const a of [clock.frame, clock.now]) {
    a.v0 = clock.map(a, real);
    a.r0 = real;
  }
  clock.speed = speed;
}

function cycle() {
  index = (index + 1) % SPEEDS.length;
  scheduleOnUI(setUiSpeed, SPEEDS[index]);
  for (const l of listeners) l();
}

/** The slow-motion chip: tap to cycle the speed. Sits left of the "UI" chip. */
export function DevTimeScaleButton() {
  const insets = useSafeAreaInsets();
  const i = useSyncExternalStore(subscribe, () => index);
  const slowed = i !== 0;
  return (
    <>
      {slowed ? <ClipClock top={insets.top + 4} /> : null}
      <Pressable
      accessibilityLabel={`Animation speed ${LABELS[i]}, tap to change`}
      testID="dev-time-scale"
      onPress={cycle}
      className={
        slowed
          ? "absolute right-12 z-50 rounded-sm bg-danger px-2 py-1 dark:bg-danger-dark"
          : "absolute right-12 z-50 rounded-sm bg-content px-2 py-1 dark:bg-content-dark"
      }
      style={{ top: insets.top + 4 }}
    >
      <ThemedText type="overline" className="text-canvas dark:text-canvas-dark">
        {LABELS[i]}
      </ThemedText>
      </Pressable>
    </>
  );
}

/** The last clip's time in ms, written on the UI thread (not a re-render per frame). */
function ClipClock({ top }: { top: number }) {
  const props = useAnimatedProps(
    () => ({ text: `t ${Math.round(DEV_CLIP_T.get())}` }) as unknown as TextInputProps,
  );
  return (
    <View
      pointerEvents="none"
      className="absolute right-[84px] z-50 rounded-sm bg-danger px-2 dark:bg-danger-dark"
      style={{ top }}
    >
      <AnimatedTextInput
        editable={false}
        defaultValue="t 0"
        animatedProps={props}
        underlineColorAndroid="transparent"
        // No `text-*` alignment class on a TextInput (react-native-css 3.0.7 throws).
        style={{
          width: 64,
          padding: 0,
          includeFontPadding: false,
          fontSize: 13,
          lineHeight: 20,
          color: "white",
          fontVariant: ["tabular-nums"],
        }}
      />
    </View>
  );
}
