import { useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { haptics } from "@/utils/haptics";
import { useFrameMeter } from "./frame-meter";
import { SpikeShell, Toggle } from "./spike-shell";

/*
 * `mark-done-commit` (spec §9), on ONE clock with two hit-stops, as the
 * effects-table card lays it out. Clip times (the clock's own ms):
 *   0–110   the card lifts 12px, scale 1.04 (TOK lift-card)
 *   110     slam: flat, mint, the table dips 3px, the ink ring spreads — FREEZE 70
 *   320–630 tossed onto today's tile on an arc (310 ms) — FREEZE 70 on landing
 * Haptics on REAL time: press at 0, thud at 170, success at 700 (= 630 + 70).
 */
const LIFT_END = 110;
const TOSS_AT = 320;
const LAND_AT = 630;
const END_REAL = 1100;
const LIFT_PX = 12;
const LIFT_SCALE = 1.04;
const DIP_PX = 3;
const ARC_PX = 48; // Motion.distance.deal is the same 48; the card arcs by it
const CARD_W = 240;
const CARD_H = 150;
const TILE = 64;
const TILE_GAP = 100;
/** The tile's centre relative to the card's resting centre. */
const TILE_DY = CARD_H + TILE_GAP + TILE / 2 - CARD_H / 2;
const CUES = [
  { at: 170, id: "thud" },
  { at: 700, id: "success" },
] as const;

type CueId = (typeof CUES)[number]["id"];

/** Real ms → clip ms, holding the clock through each freeze. */
function clockAt(real: number, hitStop: boolean): number {
  "worklet";
  if (!hitStop) return real;
  const freezes = [LIFT_END, LAND_AT];
  let held = 0;
  for (const at of freezes) {
    if (real < at + held) return real - held;
    if (real < at + held + Motion.camera.hitStop) return at;
    held += Motion.camera.hitStop;
  }
  return real - held;
}

function seg(t: number, a: number, b: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (t - a) / (b - a)));
}

/**
 * DEVICE SPIKE probe 3 — hit-stop and haptic beats (spec §15: "Do `press`
 * then `thud` read as two? Is the tick ladder felt as separate beats?").
 * Replay is the press. The log shows when each haptic actually reached JS.
 */
export function HitStopProbe({ onBack }: { onBack: () => void }) {
  const meter = useFrameMeter();
  const [thudOn, setThudOn] = useState(true);
  const [hitStopOn, setHitStopOn] = useState(true);
  const [log, setLog] = useState("—");
  const startedAt = useRef(0);
  // Read by the cue handler, which the frame callback captured once.
  const thudRef = useRef(true);

  const t = useSharedValue(0); // the clip clock
  const playing = useSharedValue(false);
  const origin = useSharedValue(-1); // frame timestamp of real 0
  const lastReal = useSharedValue(0);
  const hitStop = useSharedValue(true);

  const onCue = (id: CueId) => {
    const ms = Date.now() - startedAt.current;
    const thud = thudRef.current;
    if (id === "thud" && thud) haptics.thud();
    if (id === "success") haptics.success();
    setLog((l) => `${l} · ${id}${id === "thud" && !thud ? " (off)" : ""} +${ms}`);
  };

  useFrameCallback((f) => {
    if (!playing.get()) return;
    if (origin.get() < 0) origin.set(f.timestamp);
    const real = f.timestamp - origin.get();
    const prev = lastReal.get();
    for (const c of CUES) {
      if (prev < c.at && real >= c.at) scheduleOnRN(onCue, c.id);
    }
    lastReal.set(real);
    t.set(clockAt(real, hitStop.get()));
    if (real >= END_REAL) playing.set(false);
  });

  const replay = () => {
    // The press frame: the haptic and the clock start here.
    startedAt.current = Date.now();
    haptics.press();
    setLog("press +0");
    hitStop.set(hitStopOn);
    lastReal.set(0);
    origin.set(-1);
    t.set(0);
    playing.set(true);
  };

  return (
    <SpikeShell
      title="3 · Hit-stop: the stamp and the toss"
      note={`Beats: ${log}. Do press and thud read as two? Does the freeze read as weight, not a stutter?`}
      meter={meter}
      onBack={onBack}
      onReplay={replay}
      controls={
        <>
          <Toggle label="thud" value={thudOn ? "on" : "off"} onPress={() => {
              thudRef.current = !thudOn;
              setThudOn(!thudOn);
            }}
          />
          <Toggle label="Hit-stop" value={hitStopOn ? "70 ms" : "off"} onPress={() => setHitStopOn(!hitStopOn)} />
          <Toggle label="Ladder" value="tick 0–4" onPress={() => playLadder()} />
        </>
      }
    >
      <Table t={t} />
    </SpikeShell>
  );
}

/** The `tick` ladder on its own, `Motion.stagger.tile` apart. */
function playLadder() {
  ([0, 1, 2, 3, 4] as const).forEach((step) =>
    setTimeout(() => haptics.tick(step), step * Motion.stagger.tile),
  );
}

function Table({ t }: { t: SharedValue<number> }) {

  const table = useAnimatedStyle(() => {
    const c = t.get();
    // One dip on contact, eased back over 150 ms.
    const dip = c >= LIFT_END ? DIP_PX * (1 - seg(c, LIFT_END, LIFT_END + 150)) : 0;
    return { transform: [{ translateY: dip }] };
  });

  const card = useAnimatedStyle(() => {
    const c = t.get();
    const lift = c < LIFT_END ? 1 - (1 - seg(c, 0, LIFT_END)) ** 3 : 0;
    const q = seg(c, TOSS_AT, LAND_AT);
    const e = q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
    const arc = -ARC_PX * Math.sin(Math.PI * e);
    const shrink = 1 - (1 - TILE / CARD_H) * e; // the card lands tile-sized
    return {
      transform: [
                { translateY: -LIFT_PX * lift + TILE_DY * e + arc },
        { scale: (1 + (LIFT_SCALE - 1) * lift) * shrink },
      ],
    };
  });

  const mint = useAnimatedStyle(() => ({ opacity: t.get() >= LIFT_END ? 1 : 0 }));

  const ring = useAnimatedStyle(() => {
    const c = t.get();
    const q = seg(c, LIFT_END, LIFT_END + 300);
    return {
      opacity: c >= LIFT_END && q < 1 ? 0.5 * (1 - q) : 0,
      transform: [{ scale: 0.9 + 0.7 * q }],
    };
  });

  const tile = useAnimatedStyle(() => {
    const c = t.get();
    const pressIn = c >= LAND_AT ? 1 - seg(c, LAND_AT, LAND_AT + 200) : 0;
    return { transform: [{ translateY: 3 * pressIn }] };
  });
  const tileMint = useAnimatedStyle(() => ({ opacity: t.get() >= LAND_AT ? 1 : 0 }));
  const cardGone = useAnimatedStyle(() => ({ opacity: t.get() >= LAND_AT ? 0 : 1 }));

  return (
    <Animated.View style={table} className="flex-1 items-center pt-10">
      <View style={{ width: CARD_W, height: CARD_H }}>
        <Animated.View
          pointerEvents="none"
          style={ring}
          className="absolute inset-0 rounded-card border-4 border-content dark:border-content-dark"
        />
        <Animated.View style={[{ width: CARD_W, height: CARD_H }, card, cardGone]}>
          <View className="absolute inset-0 items-center justify-center rounded-card border-2 border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark">
            <ThemedText type="label">Today&apos;s action</ThemedText>
          </View>
          <Animated.View
            style={mint}
            className="absolute inset-0 items-center justify-center rounded-card bg-done-face dark:bg-done-face-dark"
          >
            <ThemedText type="heading" className="text-done-on dark:text-done-on-dark">
              ✓
            </ThemedText>
          </Animated.View>
        </Animated.View>
      </View>
      <Animated.View style={[{ marginTop: TILE_GAP, width: TILE, height: TILE }, tile]}>
        <View className="absolute inset-0 rounded-tile bg-track dark:bg-track-dark" />
        <Animated.View style={tileMint} className="absolute inset-0 rounded-tile bg-done-face dark:bg-done-face-dark" />
      </Animated.View>
    </Animated.View>
  );
}
