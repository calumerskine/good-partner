import {
  Blur,
  Canvas,
  Circle,
  createPicture,
  Picture,
  RadialGradient,
  Skia,
  vec,
} from "@shopify/react-native-skia";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { useFrameMeter } from "./frame-meter";
import { SpikeShell, Toggle } from "./spike-shell";

/** The spec's confetti count, and its named cull (§14 q1, §12). */
const CONFETTI = { full: 54, culled: 27 } as const;
const WELCOME_PIECES = 34;
const CASCADE = { chips: 12, figures: 14 } as const; // 26 Views on one clock
/** `celebrate-action`'s length (spec §9). */
const CASCADE_MS = 1240;
/** The glow's blur radius; the reference's soft lavender bloom. */
const GLOW_BLUR = 48;
const GLOW_R = 150;

const FACES = (["presence", "expression", "initiative", "resilience", "curiosity", "reliability", "done", "action"] as const).map(
  (f) => Families[f].light.face,
);

/** Deterministic, so every replay and every device draws the same field. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

type Glow = "blur" | "pre-blurred" | "none";

/**
 * DEVICE SPIKE probe 4 — load (spec §15: "Do 54 confetti pieces, the welcome
 * field and the book hold frame rate at the floor?"). All three run at once by
 * default, which is harsher than any real moment; switch them off one by one
 * to find which one costs the frames. Confetti and the cascade restart on
 * Replay; the welcome field is ambient and always running while on.
 */
export function LoadProbe({ onBack }: { onBack: () => void }) {
  const meter = useFrameMeter();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [confetti, setConfetti] = useState<0 | 27 | 54>(CONFETTI.full);
  const [welcome, setWelcome] = useState(true);
  const [glow, setGlow] = useState<Glow>("blur");
  const [cascade, setCascade] = useState(true);

  const fall = useSharedValue(0);
  const burst = useSharedValue(0);

  const replay = () => {
    fall.set(0);
    fall.set(withTiming(Motion.duration.fall, { duration: Motion.duration.fall, easing: Easing.linear }));
    burst.set(0);
    burst.set(withTiming(CASCADE_MS, { duration: CASCADE_MS, easing: Easing.linear }));
  };

  const nextConfetti = () => setConfetti(confetti === 54 ? 27 : confetti === 27 ? 0 : 54);
  const nextGlow = () => setGlow(glow === "blur" ? "pre-blurred" : glow === "pre-blurred" ? "none" : "blur");

  return (
    <SpikeShell
      title="4 · Load: confetti, welcome field, cascade"
      note="All on is the worst case. Note the worst frame for each on its own, and for 27 confetti and the pre-blurred glow."
      meter={meter}
      onBack={onBack}
      onReplay={replay}
      controls={
        <>
          <Toggle label="Confetti" value={confetti === 0 ? "off" : String(confetti)} onPress={nextConfetti} />
          <Toggle label="Welcome" value={welcome ? "on" : "off"} onPress={() => setWelcome(!welcome)} />
          <Toggle label="Glow" value={glow} onPress={nextGlow} />
          <Toggle label="Cascade" value={cascade ? "on" : "off"} onPress={() => setCascade(!cascade)} />
        </>
      }
    >
      <View
        className="flex-1"
        onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        {size.w > 0 ? (
          <>
            {welcome ? <WelcomeField w={size.w} h={size.h} glow={glow} /> : null}
            {cascade ? <Cascade t={burst} w={size.w} h={size.h} /> : null}
            {confetti > 0 ? <Confetti key={confetti} t={fall} count={confetti} w={size.w} h={size.h} /> : null}
          </>
        ) : null}
      </View>
    </SpikeShell>
  );
}

/* ── confetti: one Skia canvas, one picture per frame ─────────────────── */

type Bit = { x: number; y: number; sway: number; spin: number; r0: number; w: number; h: number; c: string };

function Confetti({ t, count, w, h }: { t: SharedValue<number>; count: number; w: number; h: number }) {
  const [bits] = useState<Bit[]>(() => {
    const r = seeded(7);
    return Array.from({ length: count }, (_, i) => ({
      x: r() * w,
      y: -20 - r() * h * 0.35,
      sway: 10 + r() * 24,
      spin: (r() - 0.5) * 900,
      r0: r() * 360,
      w: 6 + r() * 6,
      h: 10 + r() * 8,
      c: FACES[i % FACES.length],
    }));
  });

  const picture = useDerivedValue(() => {
    const q = t.get() / Motion.duration.fall;
    // The catalogue's `fall` curve, inline: a worklet cannot call the bezier factory.
    const e = 1 - (1 - q) ** 2;
    return createPicture((canvas) => {
      const paint = Skia.Paint();
      for (const b of bits) {
        paint.setColor(Skia.Color(b.c));
        canvas.save();
        canvas.translate(b.x + b.sway * Math.sin(q * 9 + b.r0), b.y + (h + 60 - b.y) * e);
        canvas.rotate(b.r0 + b.spin * q, 0, 0);
        canvas.drawRect(Skia.XYWHRect(-b.w / 2, -b.h / 2, b.w, b.h), paint);
        canvas.restore();
      }
    });
  });

  return (
    <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Picture picture={picture} />
    </Canvas>
  );
}

/* ── the welcome field: 34 Views on one loop, and the glow ───────────── */

type Piece = { x: number; y: number; s: number; round: boolean; c: string; phase: number; period: number };

function WelcomeField({ w, h, glow }: { w: number; h: number; glow: Glow }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const clock = useSharedValue(0);
  useFrameCallback((f) => clock.set(f.timestamp));

  const [pieces] = useState<Piece[]>(() => {
    const r = seeded(34);
    return Array.from({ length: WELCOME_PIECES }, (_, i) => ({
      x: r() * (w - 40),
      y: r() * (h - 40),
      s: 18 + r() * 26,
      round: r() > 0.5,
      c: FACES[i % FACES.length],
      phase: r(),
      // `ambientLife` ± 30%.
      period: Motion.duration.ambientLife * (0.7 + r() * 0.6),
    }));
  });

  const cx = useDerivedValue(() => w / 2 + (w / 4) * Math.sin((clock.get() / Motion.duration.glow[0]) * 2 * Math.PI));
  const cy = useDerivedValue(() => h / 2 + (h / 6) * Math.cos((clock.get() / Motion.duration.glow[1]) * 2 * Math.PI));
  const centre = useDerivedValue(() => vec(cx.get(), cy.get()));
  const lavender = Families.action[scheme].face;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {glow !== "none" ? (
        <Canvas style={StyleSheet.absoluteFill}>
          {glow === "blur" ? (
            <Circle cx={cx} cy={cy} r={GLOW_R} color={lavender} opacity={0.35}>
              <Blur blur={GLOW_BLUR} />
            </Circle>
          ) : (
            <Circle cx={cx} cy={cy} r={GLOW_R + GLOW_BLUR}>
              <RadialGradient c={centre} r={GLOW_R + GLOW_BLUR} colors={[`${lavender}5A`, `${lavender}00`]} />
            </Circle>
          )}
        </Canvas>
      ) : null}
      {pieces.map((p, i) => (
        <FieldPiece key={i} p={p} clock={clock} />
      ))}
    </View>
  );
}

function FieldPiece({ p, clock }: { p: Piece; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const a = ((clock.get() / p.period + p.phase) % 1) * 2 * Math.PI;
    return { transform: [{ translateY: 6 * Math.sin(a) }, { rotate: `${8 * Math.sin(a + 1)}deg` }] };
  });
  return (
    <Animated.View
      style={[
        { position: "absolute", left: p.x, top: p.y, width: p.s, height: p.s, borderRadius: p.round ? p.s / 2 : p.s * 0.13, backgroundColor: p.c },
        style,
      ]}
    />
  );
}

/* ── the cascade: 12 chips in three groups, 14 figures, one clock ──── */

function Cascade({ t, w, h }: { t: SharedValue<number>; w: number; h: number }) {
  const origin = { x: w / 2, y: h * 0.62 };
  const targets = [
    { x: w * 0.18, y: 40 },
    { x: w * 0.5, y: 40 },
    { x: w * 0.82, y: 40 },
  ];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={{ position: "absolute", left: origin.x - 32, top: origin.y - 32, width: 64, height: 64 }}
        className="rounded-tile bg-done-face dark:bg-done-face-dark"
      />
      {targets.map((g, i) => (
        <View
          key={i}
          style={{ position: "absolute", left: g.x - 28, top: g.y - 16, width: 56, height: 32 }}
          className="items-center justify-center rounded-pill bg-card dark:bg-card-dark"
        >
          <ThemedText type="overline">{i + 1}</ThemedText>
        </View>
      ))}
      {Array.from({ length: CASCADE.chips }, (_, i) => (
        <Chip key={`c${i}`} i={i} t={t} from={origin} to={targets[i % 3]} />
      ))}
      {Array.from({ length: CASCADE.figures }, (_, j) => (
        <Figure key={`f${j}`} j={j} t={t} at={origin} c={FACES[j % 6]} />
      ))}
    </View>
  );
}

type Pt = { x: number; y: number };

function Chip({ i, t, from, to }: { i: number; t: SharedValue<number>; from: Pt; to: Pt }) {
  const group = i % 3;
  const delay = group * Motion.stagger.base + Math.floor(i / 3) * Motion.stagger.item;
  const style = useAnimatedStyle(() => {
    const q = Math.min(1, Math.max(0, (t.get() - delay) / 420));
    const e = q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
    return {
      opacity: q > 0 && q < 1 ? 1 : 0,
      transform: [
        { translateX: from.x + (to.x - from.x) * e - 7 },
        { translateY: from.y + (to.y - from.y) * e - 70 * Math.sin(Math.PI * e) - 7 },
        { rotate: `${360 * e}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: "absolute", left: 0, top: 0, width: 14, height: 14 }, style]}
      className="rounded-sm bg-action-face dark:bg-action-face-dark"
    />
  );
}

function Figure({ j, t, at, c }: { j: number; t: SharedValue<number>; at: Pt; c: string }) {
  const angle = (j / CASCADE.figures) * 2 * Math.PI;
  const style = useAnimatedStyle(() => {
    const q = Math.min(1, Math.max(0, (t.get() - j * 20) / 600));
    const e = 1 - (1 - q) ** 3;
    return {
      opacity: q > 0 ? 1 - Math.max(0, (q - 0.6) / 0.4) : 0,
      transform: [
        { translateX: at.x + Math.cos(angle) * 130 * e - 9 },
        { translateY: at.y + Math.sin(angle) * 130 * e - 9 },
        { scale: 0.4 + 0.6 * e },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: "absolute", left: 0, top: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: c }, style]}
    />
  );
}
