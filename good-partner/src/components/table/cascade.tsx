import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { View, type GestureResponderEvent } from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useOptionalStage } from "@/components/stage/stage";
import { useClip, type Clip } from "@/components/stage/use-clip";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { haptics } from "@/utils/haptics";
import {
  counterAt,
  footprintAt,
  leanAt,
  pillAt,
  plaqueAt,
  promptAt,
  shockAt,
  type Point,
} from "./cascade-pose";
import { Chips } from "./chips";
import { FigureBurst } from "./figure-burst";

const C = Motion.cascade;
const CURVES = { out: Motion.bezier.out, in: Motion.bezier.in, inOut: Motion.bezier.inOut };
/** Where each group of chips lands, in arrival order (`chips.arrive`). */
export const ARRIVE = { week: C.chips.arrive[0], streak: C.chips.arrive[1], kept: C.chips.arrive[2] };

type Box = { x: number; y: number; w: number; h: number };
type Target = "tile" | "plaque" | "week" | "streak" | "kept";

type Geom = {
  /** Measured: until then the layer draws nothing and the clip waits. */
  ready: boolean;
  tile: Box;
  plaque: Box | null;
  week: Box | null;
  streak: Box | null;
  kept: Box | null;
};

const NONE: Box = { x: 0, y: 0, w: 0, h: 0 };
const EMPTY: Geom = { ready: false, tile: NONE, plaque: null, week: null, streak: null, kept: null };

type CascadeCtxValue = {
  t: SharedValue<number>;
  geom: SharedValue<Geom>;
  /** A piece's rest box, for the layer: the plaque, the counters, the streak. */
  target: (name: Target) => (node: View | null) => void;
  /** A touch began on a pill: the tap that follows is a choice, not a skip. */
  pillTouched: () => void;
};

const CascadeCtx = createContext<CascadeCtxValue | null>(null);

/** The cascade the plaque and the pills are dealt by, or null at rest. */
export function useCascade(): CascadeCtxValue | null {
  return use(CascadeCtx);
}

const centre = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

const measure = (node: View | null, origin: Box) =>
  new Promise<Box | null>((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) =>
      resolve(w > 0 && h > 0 ? { x: x - origin.x, y: y - origin.y, w, h } : null),
    );
  });

const measureRoot = (ref: RefObject<View | null>) =>
  new Promise<Box | null>((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve({ x, y, w, h }));
  });

export type Cascade = {
  clip: Clip;
  /** The tile just kept, for the week track's `focusRef`. */
  tile: RefObject<View | null>;
  /** The streak shown: the old figure until its chips land. */
  streakShown: number | null;
};

/**
 * `celebrate-action` (spec §9), T0 = the card landing on today's tile. One
 * clip: the tile pressed in and held through the second hit-stop, released
 * with a mint ring (`success` at T0); the dimension's figures; the plaque
 * dealt into the footprint; twelve chips to the week counter, the streak and
 * the days-kept counter, each group rolling its counter with `tick(1..3)`; the
 * pills dealt like small cards; the camera leaning toward the track and back.
 * Continue (the HUD's) is live from frame 0; a tap anywhere else but a pill
 * skips, the unfired `tick(3)` firing once.
 *
 * With `play` false (a recovery) it is at rest from the first frame: no
 * motion, no haptic (the host's). Reduce Motion: the end state after a
 * 100 ms fade, `success` once, the ticks dropped.
 */
export function CascadeScope({
  play,
  dimensionId,
  streak,
  footprint,
  children,
}: {
  play: boolean;
  dimensionId: string | null;
  /** The streak now, with the day just kept counted. Null: no piece. */
  streak: number | null;
  /** The card's size, for the footprint it left (the commit measured it). */
  footprint: SharedValue<{ w: number; h: number }>;
  children: (c: Cascade) => ReactNode;
}) {
  const reduced = useReduceMotion();
  const stage = useOptionalStage();
  const before = streak === null ? null : Math.max(0, streak - 1);
  const [streakShown, setStreakShown] = useState(play ? before : streak);
  const geom = useSharedValue<Geom>(EMPTY);
  const root = useRef<View>(null);
  const tile = useRef<View>(null);
  const nodes = useRef<Partial<Record<Target, View | null>>>({});
  const pill = useRef(false);
  const [ready, setReady] = useState(false);

  const clip = useClip({
    duration: C.end,
    startAtEnd: !play,
    freezes: [{ at: 0, ms: Motion.camera.hitStop }],
    cues: [
      { at: 0, id: "success" },
      { at: ARRIVE.week, id: "tick1" },
      { at: ARRIVE.streak, id: "tick2" },
      { at: ARRIVE.kept, id: "tick3" },
    ],
    // Skip fires the pending tick(3) once; Reduce Motion drops the ticks.
    peaks: reduced ? ["success"] : ["success", "tick3"],
    onCue: (id) => {
      if (id === "success") haptics.success();
      else if (id === "tick1") haptics.tick(1);
      else if (id === "tick2") {
        haptics.tick(2);
        setStreakShown(streak);
      } else if (id === "tick3") haptics.tick(3);
    },
    onEnd: () => setStreakShown(streak),
  });

  // Measured once laid out, then played: until then T0's pose (everything
  // still on the tile) holds, so nothing shows at rest first.
  const start = useEffectEvent(async () => {
    const origin = await measureRoot(root);
    if (!origin) {
      // Nothing to measure against: the pieces still deal in place.
      clip.play();
      return;
    }
    const n = nodes.current;
    const [f, plaque, week, streakBox, kept] = await Promise.all([
      measure(tile.current, origin),
      measure(n.plaque ?? null, origin),
      measure(n.week ?? null, origin),
      measure(n.streak ?? null, origin),
      measure(n.kept ?? null, origin),
    ]);
    if (__DEV__) {
      tile.current?.measureInWindow((x, y, w, h) =>
        console.log("[cascade-geom]", JSON.stringify({ origin, tileRaw: { x, y, w, h }, f, plaque })),
      );
    }
    geom.set({ ready: f !== null, tile: f ?? NONE, plaque, week, streak: streakBox, kept });
    if (f) setReady(true);
    // The lean is about the track, in the stage's own coordinates.
    if (stage && f && !reduced) stage.lean.y.set(origin.y + f.y + f.h / 2);
    clip.play();
  });
  useEffect(() => {
    if (!play) return;
    const frame = requestAnimationFrame(() => {
      void start();
    });
    return () => cancelAnimationFrame(frame);
  }, [play]);

  // The camera leans toward the track and eases back (`cam-lean`).
  const leanK = stage?.lean.k;
  useAnimatedReaction(
    () => clip.t.get(),
    (t) => {
      if (leanK && play && !reduced) leanK.set(leanAt(t, Motion.camera.lean, C, CURVES));
    },
  );
  useEffect(
    () => () => {
      leanK?.set(1);
    },
    [leanK],
  );

  const onTouchStart = (_: GestureResponderEvent) => {
    if (pill.current) {
      pill.current = false;
      return;
    }
    if (clip.playing) clip.skip();
  };

  const value: CascadeCtxValue = {
    t: clip.t,
    geom,
    target: (name) => (node) => {
      nodes.current[name] = node;
    },
    pillTouched: () => {
      pill.current = true;
    },
  };

  return (
    <CascadeCtx value={value}>
      <View ref={root} collapsable={false} className="flex-1" onTouchStart={onTouchStart}>
        {children({ clip, tile, streakShown })}
        {play && ready ? <CascadeLayer t={clip.t} geom={geom} dimensionId={dimensionId} /> : null}
        <Footprint t={clip.t} footprint={footprint} on={play} />
      </View>
    </CascadeCtx>
  );
}

/**
 * The dashed footprint the card left, under where the plaque is dealt; it
 * fades as the plaque lands. Drawn where the slot begins (the plaque's top).
 */
function Footprint({
  t,
  footprint,
  on,
}: {
  t: SharedValue<number>;
  footprint: SharedValue<{ w: number; h: number }>;
  on: boolean;
}) {
  const ctx = use(CascadeCtx);
  const style = useAnimatedStyle(() => {
    const g = ctx?.geom.get();
    const box = g?.plaque;
    const f = footprint.get();
    if (!on || !box || f.h === 0) return { opacity: 0 };
    return {
      opacity: footprintAt(t.get(), C),
      left: box.x,
      top: box.y,
      width: box.w,
      height: f.h - 10,
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", borderRadius: 22 }, style]}
      className="border-[2.5px] border-dashed border-border-strong dark:border-border-strong-dark"
    />
  );
}

/** The tile's mint ring, the figures and the chips, over the region. */
function CascadeLayer({
  t,
  geom,
  dimensionId,
}: {
  t: SharedValue<number>;
  geom: SharedValue<Geom>;
  dimensionId: string | null;
}) {
  // Read once: the layer mounts after the measure.
  const [g] = useState(() => geom.get());
  const from = centre(g.tile);
  const to = (b: Box | null, extra: number): Point | null =>
    b ? { x: b.x + extra, y: b.y + b.h / 2 } : null;
  const shockStyle = useAnimatedStyle(() => {
    const s = shockAt(t.get(), C, CURVES);
    return { opacity: s.opacity, transform: [{ scale: s.scale }] };
  });
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          {
            position: "absolute",
            left: g.tile.x,
            top: g.tile.y,
            width: g.tile.w,
            height: g.tile.h,
            borderRadius: C.shock.radius,
            borderWidth: C.shock.border,
          },
          shockStyle,
        ]}
        className="border-done-face dark:border-done-face-dark"
      />
      <FigureBurst t={t} at={from} dimensionId={dimensionId} />
      <Chips
        t={t}
        from={from}
        targets={[to(g.week, 30), to(g.streak, 34), to(g.kept, 30)]}
        dimensionId={dimensionId}
      />
    </View>
  );
}

// ── The pieces the cascade deals, used by the plaque and its slot ─────────

/** The plaque, dealt from the tile into the footprint (spring `bounce`). */
export function CascadePlaque({ children }: { children: ReactNode }) {
  const ctx = useCascade();
  const zero = useSharedValue(C.end);
  const t = ctx?.t ?? zero;
  const geom = ctx?.geom;
  const style = useAnimatedStyle(() => {
    const g = geom?.get();
    const from =
      g && g.ready && g.plaque
        ? {
            x: g.tile.x + g.tile.w / 2 - (g.plaque.x + g.plaque.w / 2),
            y: g.tile.y + g.tile.h / 2 - (g.plaque.y + g.plaque.h / 2),
          }
        : { x: 0, y: 0 };
    const p = plaqueAt(t.get(), C, Motion.spring.bounce, from);
    return {
      opacity: p.opacity,
      transform: [
        { translateX: p.x },
        { translateY: p.y },
        { scale: p.scale },
        { rotate: `${p.rotate}deg` },
      ],
    };
  });
  return (
    <View ref={ctx?.target("plaque")} collapsable={false}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}

/**
 * A counter's figure, rolled by its chips: the old number leaves up out of a
 * one-line clip as the new one comes in, and the holder pops. At rest (no
 * cascade) it is just the number.
 */
export function CascadeCounter({
  name,
  value,
  height,
  className,
}: {
  name: "week" | "kept";
  value: number;
  /** The figure's line height: the roll's clip. */
  height: number;
  className: string;
}) {
  const ctx = useCascade();
  const zero = useSharedValue(C.end);
  const t = ctx?.t ?? zero;
  const arrive = ARRIVE[name];
  const holder = useAnimatedStyle(() => ({
    transform: [{ scale: counterAt(t.get(), arrive, C, CURVES, Motion.spring.pop).scale }],
  }));
  const out = useAnimatedStyle(() => ({
    transform: [{ translateY: -counterAt(t.get(), arrive, C, CURVES, Motion.spring.pop).u * height }],
  }));
  const into = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - counterAt(t.get(), arrive, C, CURVES, Motion.spring.pop).u) * height },
    ],
  }));
  return (
    <Animated.View ref={ctx?.target(name)} collapsable={false} style={[{ transformOrigin: "0% 50%" }, holder]}>
      <View style={{ height, overflow: "hidden" }}>
        {ctx ? (
          <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, out]}>
            <ThemedText className={className}>{Math.max(0, value - 1)}</ThemedText>
          </Animated.View>
        ) : null}
        <Animated.View style={ctx ? into : null}>
          <ThemedText className={className}>{value}</ThemedText>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** The streak piece's holder, a chip target: its ref, for the measure. */
export function useStreakTarget() {
  return useCascade()?.target("streak");
}

/** The streak piece's holder: it pops (or, on a first day, comes in) as its chips land. */
export function useStreakPop(isNew: boolean) {
  const ctx = useCascade();
  const zero = useSharedValue(C.end);
  const t = ctx?.t ?? zero;
  return useAnimatedStyle(() => {
    const c = counterAt(t.get(), ARRIVE.streak, C, CURVES, Motion.spring.pop, isNew);
    return { opacity: c.opacity, transform: [{ scale: c.scale }] };
  });
}

/** The reflection prompt, fading in, and each pill dealt like a small card. */
export function usePromptFade() {
  const ctx = useCascade();
  const zero = useSharedValue(C.end);
  const t = ctx?.t ?? zero;
  return useAnimatedStyle(() => ({ opacity: promptAt(t.get(), C, Motion.duration.fast) }));
}

export function CascadePill({ index, children }: { index: number; children: ReactNode }) {
  const ctx = useCascade();
  const zero = useSharedValue(C.end);
  const t = ctx?.t ?? zero;
  const style = useAnimatedStyle(() => {
    const p = pillAt(t.get(), index, C, Motion.spring.card);
    return {
      opacity: p.opacity,
      transform: [{ translateY: p.y }, { rotate: `${p.rotate}deg` }, { scale: p.scale }],
    };
  });
  return (
    <Animated.View style={style} onTouchStart={() => ctx?.pillTouched()}>
      {children}
    </Animated.View>
  );
}
