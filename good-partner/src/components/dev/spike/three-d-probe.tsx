import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useFrameMeter } from "./frame-meter";
import { SpikeShell, Toggle } from "./spike-shell";

/** effects-table.js TOK `persp`: "900–1200 px, per element". */
const PERSPECTIVE = 1000;
/** effects-table.js TOK `page-turn`: "rotateY 0 to −180 about the spine, 240 ms". */
const PAGE_TURN_MS = 240;
/** Four pages, one per week, turned back to back with a breath between. */
const PAGE_GAP_MS = 20;
const PAGES = [1, 2, 3, 4];
const BOOK_MS = PAGES.length * (PAGE_TURN_MS + PAGE_GAP_MS);

type Mode = "3d" | "flat";

/**
 * DEVICE SPIKE probe 2 — 3D (spec §12, §15: "Do `perspective` and
 * `backfaceVisibility` hold on Android for the flip, the hinge and the page
 * turn?"). `perspective` is first in every transform array.
 *
 * Look for: a back face bleeding through the front (backface not hidden), a
 * leaf or page drawn flat or clipped at its edge, faces swapping at the wrong
 * moment. "Flat" shows each effect's named fallback: a cross-fade for the
 * flip, a tile-drop (scale from the row) for the hinge, a cross-fade of
 * spreads for the book.
 */
export function ThreeDProbe({ onBack }: { onBack: () => void }) {
  const meter = useFrameMeter();
  const [flipMode, setFlipMode] = useState<Mode>("3d");
  const [hingeMode, setHingeMode] = useState<Mode>("3d");
  const [bookMode, setBookMode] = useState<Mode>("3d");
  const [faceUp, setFaceUp] = useState(false);

  const flip = useSharedValue(0); // 0 = back up, 1 = face up
  const hinge = useSharedValue(0); // 0 = folded shut, 1 = open
  const book = useSharedValue(0); // ms on the book's one clock

  const replay = () => {
    const to = faceUp ? 0 : 1;
    setFaceUp(!faceUp);
    flip.set(
      flipMode === "3d"
        ? withSpring(to, Motion.spring.card)
        : withTiming(to, { duration: Motion.duration.fast, easing: Easing.linear }),
    );
    hinge.set(0);
    hinge.set(withSpring(1, Motion.spring.hinge));
    book.set(0);
    book.set(withTiming(BOOK_MS, { duration: BOOK_MS, easing: Easing.linear }));
  };

  return (
    <SpikeShell
      title="2 · 3D: flip, hinge, page turn"
      note="Back faces must never show through. Compare each with its flat fallback on Android especially."
      meter={meter}
      onBack={onBack}
      onReplay={replay}
      controls={
        <>
          <Toggle label="Flip" value={flipMode} onPress={() => setFlipMode(flipMode === "3d" ? "flat" : "3d")} />
          <Toggle label="Hinge" value={hingeMode} onPress={() => setHingeMode(hingeMode === "3d" ? "flat" : "3d")} />
          <Toggle label="Book" value={bookMode} onPress={() => setBookMode(bookMode === "3d" ? "flat" : "3d")} />
        </>
      }
    >
      <View className="flex-1 items-center justify-around py-4">
        <FlipCard flip={flip} mode={flipMode} />
        <Hinge hinge={hinge} mode={hingeMode} />
        <Book t={book} mode={bookMode} />
      </View>
    </SpikeShell>
  );
}

function FlipCard({ flip, mode }: { flip: SharedValue<number>; mode: Mode }) {
  const front = useAnimatedStyle(() => {
    const f = flip.get();
    if (mode === "flat") return { opacity: f, transform: [{ perspective: PERSPECTIVE }, { rotateY: "0deg" }] };
    return { opacity: 1, transform: [{ perspective: PERSPECTIVE }, { rotateY: `${180 - f * 180}deg` }] };
  });
  const back = useAnimatedStyle(() => {
    const f = flip.get();
    if (mode === "flat") return { opacity: 1 - f, transform: [{ perspective: PERSPECTIVE }, { rotateY: "0deg" }] };
    return { opacity: 1, transform: [{ perspective: PERSPECTIVE }, { rotateY: `${-f * 180}deg` }] };
  });
  return (
    <View style={{ width: 200, height: 120 }}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backfaceVisibility: "hidden" }, back]}
        className="items-center justify-center rounded-card bg-navy dark:bg-navy-dark"
      >
        <ThemedText type="label" className="text-navy-ink dark:text-navy-ink-dark">
          Back (deck)
        </ThemedText>
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backfaceVisibility: "hidden" }, front]}
        className="items-center justify-center rounded-card border-2 border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark"
      >
        <ThemedText type="label">Front (today&apos;s action)</ThemedText>
      </Animated.View>
    </View>
  );
}

/** A pop-up page: two leaves hinged at the spine, opening from edge-on to flat. */
function Hinge({ hinge, mode }: { hinge: SharedValue<number>; mode: Mode }) {
  const left = useAnimatedStyle(() => {
    const h = hinge.get();
    if (mode === "flat") return { transform: [{ perspective: PERSPECTIVE }, { scaleY: h }] };
    return { transform: [{ perspective: PERSPECTIVE }, { rotateY: `${(1 - h) * 90}deg` }] };
  });
  const right = useAnimatedStyle(() => {
    const h = hinge.get();
    if (mode === "flat") return { transform: [{ perspective: PERSPECTIVE }, { scaleY: h }] };
    return { transform: [{ perspective: PERSPECTIVE }, { rotateY: `${-(1 - h) * 90}deg` }] };
  });
  return (
    <View className="flex-row" style={{ width: 240, height: 110 }}>
      <Animated.View
        style={[{ flex: 1, transformOrigin: mode === "flat" ? "center bottom" : "right center", backfaceVisibility: "hidden" }, left]}
        className="items-center justify-center rounded-l-card bg-done-face dark:bg-done-face-dark"
      >
        <ThemedText type="overline" className="text-done-on dark:text-done-on-dark">
          Left leaf
        </ThemedText>
      </Animated.View>
      <Animated.View
        style={[{ flex: 1, transformOrigin: mode === "flat" ? "center bottom" : "left center", backfaceVisibility: "hidden" }, right]}
        className="items-center justify-center rounded-r-card bg-done-soft dark:bg-done-soft-dark"
      >
        <ThemedText type="overline" className="text-done-ink dark:text-done-ink-dark">
          Right leaf
        </ThemedText>
      </Animated.View>
    </View>
  );
}

/**
 * The finale's book: the cover's inside on the left, the emblem under four
 * pages on the right. Each page is two views sharing the spine: its front over
 * the right half, hinged at its left edge, and its back over the left half,
 * hinged at its right edge, each hidden while it faces away. All four derive
 * from one clock `t`.
 */
function Book({ t, mode }: { t: SharedValue<number>; mode: Mode }) {
  return (
    <View style={{ width: BOOK_W * 2, height: BOOK_H }}>
      <View
        style={{ position: "absolute", left: 0, top: 0, width: BOOK_W, height: BOOK_H }}
        className="items-center justify-center rounded-l-card bg-navy-2 dark:bg-navy-2-dark"
      >
        <ThemedText type="overline" className="text-navy-ink dark:text-navy-ink-dark">
          Cover
        </ThemedText>
      </View>
      <View
        style={{ position: "absolute", left: BOOK_W, top: 0, width: BOOK_W, height: BOOK_H }}
        className="items-center justify-center rounded-r-card bg-navy-2 dark:bg-navy-2-dark"
      >
        <ThemedText type="overline" className="text-navy-ink dark:text-navy-ink-dark">
          Emblem
        </ThemedText>
      </View>
      {/* First page on top: drawn last. A turned page's back lies over the
          earlier ones', so backs draw in page order too. */}
      {[...PAGES].reverse().map((n) => (
        <PageFront key={`f${n}`} n={n} t={t} mode={mode} />
      ))}
      {PAGES.map((n) => (
        <PageBack key={`b${n}`} n={n} t={t} mode={mode} />
      ))}
    </View>
  );
}

const BOOK_W = 140;
const BOOK_H = 150;

/** 0..1 through page `n`'s turn, eased in-out (inline: a worklet cannot call the bezier factory). */
function turnAt(t: number, n: number): number {
  "worklet";
  const start = (n - 1) * (PAGE_TURN_MS + PAGE_GAP_MS);
  const q = Math.min(1, Math.max(0, (t - start) / PAGE_TURN_MS));
  return q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
}

function PageFront({ n, t, mode }: { n: number; t: SharedValue<number>; mode: Mode }) {
  const style = useAnimatedStyle(() => {
    const e = turnAt(t.get(), n);
    if (mode === "flat") return { opacity: 1 - e, transform: [{ perspective: PERSPECTIVE }, { rotateY: "0deg" }] };
    return { opacity: 1, transform: [{ perspective: PERSPECTIVE }, { rotateY: `${-180 * e}deg` }] };
  });
  return (
    <Animated.View
      style={[
        { position: "absolute", left: BOOK_W, top: 0, width: BOOK_W, height: BOOK_H, transformOrigin: "left center", backfaceVisibility: "hidden" },
        style,
      ]}
      className="items-center justify-center rounded-r-card bg-card dark:bg-card-dark"
    >
      <ThemedText type="overline">Week {n}</ThemedText>
    </Animated.View>
  );
}

function PageBack({ n, t, mode }: { n: number; t: SharedValue<number>; mode: Mode }) {
  const style = useAnimatedStyle(() => {
    const e = turnAt(t.get(), n);
    if (mode === "flat") return { opacity: e, transform: [{ perspective: PERSPECTIVE }, { rotateY: "0deg" }] };
    return { opacity: 1, transform: [{ perspective: PERSPECTIVE }, { rotateY: `${180 - 180 * e}deg` }] };
  });
  return (
    <Animated.View
      style={[
        { position: "absolute", left: 0, top: 0, width: BOOK_W, height: BOOK_H, transformOrigin: "right center", backfaceVisibility: "hidden" },
        style,
      ]}
      className="items-center justify-center rounded-l-card bg-done-soft dark:bg-done-soft-dark"
    >
      <ThemedText type="overline" className="text-done-ink dark:text-done-ink-dark">
        Week {n} · back
      </ThemedText>
    </Animated.View>
  );
}
