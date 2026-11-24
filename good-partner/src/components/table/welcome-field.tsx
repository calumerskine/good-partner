import { BlurMask, Canvas, Circle, RadialGradient, vec } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import { AppState, StyleSheet, View, type LayoutRectangle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors, Families } from "@/theme";
import { bezierAt } from "./deal-pose";
import { fieldLayout, lifeAt, type FieldPiece } from "./welcome-field-layout";

/**
 * The welcome glow's form, the device spike's call (`load-probe`): `blur` (as
 * specified: Skia blurred blooms), `pre-blurred` (radial gradients, no blur
 * pass) or `none`.
 */
export const WELCOME_GLOW: "blur" | "pre-blurred" | "none" = "blur";

const W = Motion.welcome;
const TONE = Colors.light.navyMuted;

/**
 * One clock for the welcome screen's ambient life, in ms. It runs while the app
 * is in the foreground and stops in the background (`welcome-ambient`: the
 * loops pause when the screen loses focus); the screen itself is only mounted
 * while it is on the table. Under Reduce Motion it never runs: Static.
 */
function useAmbientClock(): { clock: SharedValue<number>; still: boolean } {
  const still = useReduceMotion();
  const clock = useSharedValue(0);
  const last = useSharedValue(-1);
  const frame = useFrameCallback((f) => {
    "worklet";
    const prev = last.get();
    last.set(f.timestamp);
    if (prev >= 0) clock.set(clock.get() + (f.timestamp - prev));
  }, false);
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setActive(s === "active"));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const run = active && !still;
    // Resumes from where it paused: the first frame back adds no time.
    if (run) last.set(-1);
    frame.setActive(run);
    return () => frame.setActive(false);
  }, [active, still, frame, last]);
  return { clock, still };
}

/**
 * The welcome field (`welcome-ambient`): 34 faint periwinkle circles, squares
 * and rings over the whole screen, each fading in, drifting and fading out on
 * its own life — `tempoMs` ± 30% — from its own place in it, so the field is
 * already alive and keeps refreshing. Nothing is placed behind the copy:
 * `quiet` is the copy block, in this field's coordinates. Decoration: no
 * touches, hidden from the screen reader. Reduce Motion: Static — every shape
 * shown still at full strength.
 */
export function WelcomeField({
  tempoMs,
  quiet,
}: {
  tempoMs: number;
  quiet: LayoutRectangle | null;
}) {
  const { clock, still } = useAmbientClock();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const quietY = quiet?.y ?? null;
  const quietH = quiet?.height ?? null;
  const pieces = useMemo(
    () =>
      size
        ? fieldLayout({
            w: size.w,
            h: size.h,
            quiet: quietY !== null && quietH !== null ? { y: quietY, height: quietH } : null,
            n: W.pieces,
            seed: W.seed,
            min: W.min,
            max: W.max,
            tempo: tempoMs,
            spread: W.lifeSpread,
            pad: W.quietPad,
          })
        : [],
    [size, quietY, quietH, tempoMs],
  );

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (size?.w !== width || size?.h !== height) setSize({ w: width, h: height });
      }}
    >
      {/* Until the copy is measured nothing is placed: a shape must never
          appear behind the type and then move. */}
      {quiet
        ? pieces.map((p, i) => <Piece key={i} p={p} clock={clock} still={still} />)
        : null}
    </View>
  );
}

function Piece({ p, clock, still }: { p: FieldPiece; clock: SharedValue<number>; still: boolean }) {
  const ring = p.shape === "ring";
  const alpha = ring ? W.ringAlpha : W.fillAlpha;
  const style = useAnimatedStyle(() => {
    if (still) return { opacity: alpha, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: `${p.rot}deg` }, { scale: 1 }] };
    const q = (((clock.get() / p.life + p.phase) % 1) + 1) % 1;
    const l = lifeAt(q, W.inAt, W.outAt, Motion.bezier.inOut);
    return {
      opacity: alpha * l.opacity,
      transform: [
        { translateX: p.dx * l.travel },
        { translateY: p.dy * l.travel },
        { rotate: `${p.rot + W.turn * l.turn}deg` },
        { scale: l.scale },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: p.x,
          top: p.y,
          width: p.size,
          height: p.size,
          borderRadius: p.shape === "square" ? p.size * 0.26 : p.size / 2,
          backgroundColor: ring ? undefined : TONE,
          borderWidth: ring ? p.size * W.ringEdge : 0,
          borderColor: ring ? TONE : undefined,
        },
        style,
      ]}
    />
  );
}

/** The three blooms (`.w-glow .wglow.a/b/c` in `ledge.css`): from, to, scale, period, alpha. */
const BLOOMS = [
  { r: 115, from: [-50, -30], to: [30, 10], scale: 1.15, period: Motion.duration.glow[0], alpha: 0.55, tone: "action" },
  { r: 85, from: [60, 20], to: [-40, -30], scale: 0.9, period: Motion.duration.glow[1], alpha: 0.55, tone: "muted" },
  { r: 70, from: [10, 80], to: [-50, 30], scale: 1.2, period: Motion.duration.glow[2], alpha: 0.35, tone: "presence" },
] as const;
/** The blooms' blur (`filter: blur(46px)`). */
const GLOW_BLUR = 46;
/** Room round the logo's box for the blooms to drift and spread into. */
const GLOW_PAD = 160;

/**
 * The glow behind the welcome logo: three soft blooms — lavender, periwinkle
 * and presence — each drifting to and fro over its own 14–20 s. Drawn in Skia
 * (a View's blur is Android-only), or as gradients per `WELCOME_GLOW`. It
 * fills its parent, the logo's box, with room to spread past it. Reduce
 * Motion: Static, at its rest pose.
 */
export function WelcomeGlow() {
  const { clock } = useAmbientClock();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  if (WELCOME_GLOW === "none") return null;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", left: -GLOW_PAD, right: -GLOW_PAD, top: -GLOW_PAD, bottom: -GLOW_PAD }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (box?.w !== width || box?.h !== height) setBox({ w: width, h: height });
      }}
    >
      {box ? (
        <Canvas style={StyleSheet.absoluteFill}>
          {BLOOMS.map((b, i) => (
            <Bloom key={i} bloom={b} clock={clock} cx={box.w / 2} cy={box.h / 2} />
          ))}
        </Canvas>
      ) : null}
    </View>
  );
}

function Bloom({
  bloom,
  clock,
  cx,
  cy,
}: {
  bloom: (typeof BLOOMS)[number];
  clock: SharedValue<number>;
  cx: number;
  cy: number;
}) {
  const color =
    bloom.tone === "action"
      ? Families.action.light.face
      : bloom.tone === "presence"
        ? Families.presence.light.face
        : TONE;
  // To and fro (`alternate`), eased each way.
  const u = useDerivedValue(() => {
    const k = (clock.get() / bloom.period) % 2;
    return bezierAt(Motion.bezier.inOut, k <= 1 ? k : 2 - k);
  });
  const x = useDerivedValue(() => cx + bloom.from[0] + (bloom.to[0] - bloom.from[0]) * u.get());
  const y = useDerivedValue(() => cy + bloom.from[1] + (bloom.to[1] - bloom.from[1]) * u.get());
  const r = useDerivedValue(() => bloom.r * (1 + (bloom.scale - 1) * u.get()));
  const centre = useDerivedValue(() => vec(x.get(), y.get()));
  const outer = useDerivedValue(() => r.get() + GLOW_BLUR);
  if (WELCOME_GLOW === "pre-blurred") {
    const a = Math.round(bloom.alpha * 255)
      .toString(16)
      .padStart(2, "0");
    return (
      <Circle cx={x} cy={y} r={outer}>
        <RadialGradient c={centre} r={outer} colors={[`${color}${a}`, `${color}00`]} />
      </Circle>
    );
  }
  return (
    <Circle cx={x} cy={y} r={r} color={color} opacity={bloom.alpha}>
      <BlurMask blur={GLOW_BLUR} style="normal" />
    </Circle>
  );
}
