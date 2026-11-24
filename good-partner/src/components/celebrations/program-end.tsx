import { StatusBar } from "expo-status-bar";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useOptionalStage } from "@/components/stage/stage";
import { useClip } from "@/components/stage/use-clip";
import { Book } from "@/components/table/book";
import { Confetti } from "@/components/table/confetti";
import { Emblem } from "@/components/table/emblem";
import {
  captionAt,
  captionWeek,
  emblemAt,
  faceAt,
  gatherAt,
  programCues,
  textAt,
} from "@/components/table/program-pose";
import { ThemedText } from "@/components/themed-text";
import { Board } from "@/components/ui/board";
import { OnNavyProvider } from "@/components/ui/navy";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Families, ScreenGutter } from "@/theme";
import { haptics } from "@/utils/haptics";
import { resolveDimension } from "@/utils/theme/dimension-style";
import type { TileState } from "@/utils/program/tile-state";

const P = Motion.program;
const CUES = programCues(P);
const TICKS = { tick0: 0, tick1: 1, tick2: 2, tick3: 3 } as const;

type ProgramEndProps = {
  heading: string;
  body: string;
  /** The board as one element: "20 days, every one kept". */
  boardLabel: string;
  dimensionIds: readonly string[];
  /** Each week's dimension, in order: the left page of its spread as the book riffles. */
  weekDimensionIds: readonly string[];
  /** "Week 2": the caption under the book while its pages turn. */
  caption: (week: number) => string;
  board: {
    day: number;
    keptToday: boolean;
    totalDays: number;
    tileLabel: (day: number, state: TileState) => string;
    weekLabel: (week: number) => string;
  };
  /** Play `celebrate-program` from the pull-out; otherwise it is drawn at rest. */
  play?: boolean;
  /** Continue was pressed: whatever has not landed lands now. */
  settle?: boolean;
  /** Touches inside this many ms of the start are ignored (rule 15: the finale's 400). */
  guardMs?: number;
  /** The CTA goes live (`fin + cta`, or at once on a skip or under Reduce Motion). */
  onCta?: () => void;
  /** Bumped by a touch on the CTA's place before it is live: a skip, past the guard. */
  skip?: number;
};

/** `.bookarea`: 350 × 290, the book at (25, 34), the emblem at (120, 74). */
const AREA_W = 350;
const AREA_H = 290;
const BOOK_X = 25;
const BOOK_Y = 34;
/** The book's spine, where the board's tiles fly to: (25 + 150, 34 + 95). */
const SPINE_X = BOOK_X + 150;
const SPINE_Y = BOOK_Y + 95;
const EMBLEM_X = 120;
const EMBLEM_Y = 74;
const EMBLEM = 110;
/** `.bkcap`: "Week n", 246 from the area's top. */
const CAPTION_Y = 246;
/** `FIG6`: the six faces standing round the book, one per dimension: left, top, size. */
const FACES: readonly [number, number, number][] = [
  [2, 30, 48],
  [300, 22, 52],
  [-6, 176, 42],
  [306, 168, 46],
  [44, 238, 30],
  [276, 240, 34],
];
const WEEKS = [1, 2, 3, 4];

type Centre = { cx: number; cy: number };

const measure = (node: View | null) =>
  new Promise<Centre | null>((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve(w > 0 ? { cx: x + w / 2, cy: y + h / 2 } : null));
  });

/**
 * `celebrate-program` on the night board (`r-night`), ending in Task 18's rest
 * state: the book open on its last spread with the emblem standing out of the
 * fold, the six faces standing round it, "{Program}, complete", and the board
 * laid back out, every tile mint. "See how you've changed" is the scene's
 * footer.
 *
 * With `play`, one clip (`Motion.program`) from the camera's pull-out (the
 * host's `go("board", { kind: "pull-out" })`): the night comes down, a closed
 * navy book rises, the board's twenty tiles fly into it row by row
 * (`tick(0..3)`), the cover opens and a page turns for each week, the emblem
 * stands up (`heavy`, `heavy` 140 ms apart: two cues of one peak), the six
 * faces stand, the title rises, confetti falls once in one canvas and goes,
 * and the board is laid back out; the CTA goes live at 2.9 s. After the 400 ms
 * arrival guard a touch anywhere skips it (the camera with it; one `heavy` if
 * none has fired). Reduce Motion: the camera cuts, the night snaps, the end
 * state fades in over 100 ms, one `heavy`, no confetti.
 *
 * `Motion.program.style` `"emblem"` is spec §12's fallback: the board is
 * never gathered and no page turns; the open book fades in under the emblem.
 */
export function ProgramEnd({
  heading,
  body,
  boardLabel,
  dimensionIds,
  weekDimensionIds,
  caption,
  board,
  play = false,
  settle = false,
  guardMs = 0,
  onCta,
  skip = 0,
}: ProgramEndProps) {
  const { width } = useWindowDimensions();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduced = useReduceMotion();
  const stage = useOptionalStage();
  const s = Math.min(1, (width - ScreenGutter * 2) / AREA_W);
  const book = P.style === "book";

  // The status bar's glyphs go light with the ground, not before it.
  const [night, setNight] = useState(!play);
  const [confettiGone, setConfettiGone] = useState(!play);
  const skipping = useRef(false);
  const spineRef = useRef<View>(null);
  const tileNodes = useRef<(View | null)[]>([]);
  const froms = useSharedValue<{ dx: number; dy: number }[]>([]);

  const clip = useClip({
    duration: P.end,
    startAtEnd: !play,
    cues: CUES,
    // Skip and Reduce Motion: the night, one heavy, the CTA; the ticks are dropped.
    peaks: ["night", "heavy", "cta"],
    guardMs,
    onCue: (id) => {
      if (id === "night") {
        stage?.setNight(true, skipping.current || reduced ? 0 : P.night.ms);
        setNight(true);
      } else if (id === "heavy") haptics.heavy();
      else if (id === "cta") onCta?.();
      else if (id in TICKS) haptics.tick(TICKS[id as keyof typeof TICKS]);
    },
    onEnd: () => setConfettiGone(true),
  });

  // Laid out first, so the board's tiles and the spine can be measured. The
  // camera has just started its pull-out: offsets are divided by its zoom.
  const start = useEffectEvent(async () => {
    const [spine, ...tiles] = await Promise.all([
      measure(spineRef.current),
      ...Array.from({ length: board.totalDays }, (_, i) => measure(tileNodes.current[i] ?? null)),
    ]);
    const k = stage?.camera.k.get() ?? 1;
    froms.set(
      tiles.map((tile) =>
        spine && tile ? { dx: (spine.cx - tile.cx) / k, dy: (spine.cy - tile.cy) / k } : { dx: 0, dy: 0 },
      ),
    );
    clip.play();
    // Continue landed it before it could start: straight to rest, one heavy.
    if (settle) {
      skipping.current = true;
      clip.skip();
    }
  });
  useEffect(() => {
    if (!play) return;
    const frame = requestAnimationFrame(() => {
      void start();
    });
    return () => cancelAnimationFrame(frame);
  }, [play]);

  const land = useEffectEvent(() => {
    if (!clip.playing) return;
    skipping.current = true;
    clip.skip();
  });
  useEffect(() => {
    if (settle) land();
  }, [settle]);

  const onTouchStart = () => {
    if (!clip.playing || clip.guarded()) return;
    skipping.current = true;
    stage?.snap();
    clip.skip();
  };

  // The HUD's hidden CTA forwards its touches here.
  const skipFromHud = useEffectEvent(onTouchStart);
  useEffect(() => {
    if (skip !== 0) skipFromHud();
  }, [skip]);

  const t = clip.t;
  const moving = play && !reduced;
  const area = (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="self-center"
      style={{ width: AREA_W * s, height: AREA_H * s }}
    >
      {FACES.map(([left, top, size], i) => (
        <Standing
          key={i}
          t={moving ? t : null}
          pose={(v) => {
            "worklet";
            return faceAt(v, i, P, Motion.spring.stand);
          }}
          style={{ left: left * s, top: top * s, width: size * s, height: size * s }}
        >
          <View
            style={{
              flex: 1,
              borderRadius: 999,
              backgroundColor: Families[resolveDimension(dimensionIds[i]).family][scheme].face,
            }}
          />
        </Standing>
      ))}
      <View style={{ position: "absolute", left: BOOK_X * s, top: BOOK_Y * s }}>
        {moving && book ? (
          <Book
            totalDays={board.totalDays}
            dimensionIds={dimensionIds}
            scale={s}
            motion={{ t, weeks: weekDimensionIds }}
          />
        ) : moving ? (
          <FadeAt t={t} at={P.fin}>
            <Book totalDays={board.totalDays} dimensionIds={dimensionIds} scale={s} />
          </FadeAt>
        ) : (
          <Book totalDays={board.totalDays} dimensionIds={dimensionIds} scale={s} />
        )}
      </View>
      {/* Where the board's tiles fly to: the book's spine. */}
      <View
        ref={spineRef}
        collapsable={false}
        pointerEvents="none"
        style={{ position: "absolute", left: SPINE_X * s, top: SPINE_Y * s, width: 1, height: 1 }}
      />
      {/* The emblem's box includes its ring, so it is offset by the ring. */}
      <Standing
        t={moving ? t : null}
        pose={(v) => {
          "worklet";
          return emblemAt(v, P, Motion.spring.stand);
        }}
        style={{ left: EMBLEM_X * s - 6, top: EMBLEM_Y * s - 6, zIndex: 30 }}
      >
        <Emblem size={EMBLEM * s} />
      </Standing>
      {moving && book
        ? WEEKS.map((w) => (
            <Caption key={w} t={t} week={w} top={CAPTION_Y * s}>
              {caption(w)}
            </Caption>
          ))
        : null}
    </View>
  );

  const content = (
    <View className="gap-[16px]">
      {area}
      <View className="items-center gap-[4px]">
        <RiseAt t={moving ? t : null} at={P.fin + P.text.title}>
          <ThemedText type="display" accessibilityRole="header" className="text-center">
            {heading}
          </ThemedText>
        </RiseAt>
        <RiseAt t={moving ? t : null} at={P.fin + P.text.line}>
          <ThemedText type="body" className="text-center text-navy-muted dark:text-navy-muted-dark">
            {body}
          </ThemedText>
        </RiseAt>
      </View>
      <View accessible accessibilityLabel={boardLabel}>
        <Board
          {...board}
          wrapTile={
            moving && book
              ? (i, tile) => (
                  <Gathered
                    t={t}
                    i={i}
                    froms={froms}
                    nodeRef={(node) => {
                      tileNodes.current[i] = node;
                    }}
                  >
                    {tile}
                  </Gathered>
                )
              : undefined
          }
        />
      </View>
    </View>
  );

  return (
    <OnNavyProvider value>
      {night ? <StatusBar style="light" /> : null}
      <View className="flex-1" onTouchStart={onTouchStart}>
        <ScreenShell>
          {play && reduced ? (
            <Animated.View entering={FadeIn.duration(Motion.reduce.fade)}>{content}</Animated.View>
          ) : (
            content
          )}
        </ScreenShell>
        {moving && !confettiGone ? <Confetti t={t} dimensionIds={dimensionIds} /> : null}
      </View>
    </OnNavyProvider>
  );
}

/** A paper piece standing up about its bottom edge on the finale's clock; at rest without one. */
function Standing({
  t,
  pose,
  style,
  children,
}: {
  t: SharedValue<number> | null;
  pose: (t: number) => { opacity: number; rotateX: number };
  style: { left: number; top: number; width?: number; height?: number; zIndex?: number };
  children: ReactNode;
}) {
  const animated = useAnimatedStyle(() => {
    if (t === null) return { opacity: 1, transform: [{ perspective: P.standPerspective }, { rotateX: "0deg" }] };
    const p = pose(t.get());
    return {
      opacity: p.opacity,
      transform: [{ perspective: P.standPerspective }, { rotateX: `${p.rotateX}deg` }],
    };
  });
  return (
    <Animated.View
      style={[{ position: "absolute", transformOrigin: "center bottom" }, style, animated]}
    >
      {children}
    </Animated.View>
  );
}

/** `content-rise` on the finale's clock: a line only rises, it never turns. */
function RiseAt({ t, at, children }: { t: SharedValue<number> | null; at: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    if (t === null) return { opacity: 1, transform: [{ translateY: 0 }] };
    const r = textAt(t.get(), at, P, Motion.bezier.out);
    return { opacity: r.opacity, transform: [{ translateY: r.y }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The fallback's book: fades in at `at`, never turns. */
function FadeAt({ t, at, children }: { t: SharedValue<number>; at: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: textAt(t.get(), at, P, Motion.bezier.out).opacity }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** "Week n" under the book: shown while the book is on week `n`. Swapped, never turned. */
function Caption({
  t,
  week,
  top,
  children,
}: {
  t: SharedValue<number>;
  week: number;
  top: number;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const v = t.get();
    return { opacity: captionWeek(v, P) === week ? captionAt(v, P) : 0 };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: 0, right: 0, top, alignItems: "center" }, style]}
    >
      <ThemedText type="label" className="text-navy-muted dark:text-navy-muted-dark">
        {children}
      </ThemedText>
    </Animated.View>
  );
}

/**
 * One board tile on the finale's clock: lifted with its row and flown into the
 * book's spine, then laid back out standing up from flat.
 */
function Gathered({
  t,
  i,
  froms,
  nodeRef,
  children,
}: {
  t: SharedValue<number>;
  i: number;
  froms: SharedValue<{ dx: number; dy: number }[]>;
  nodeRef: (node: View | null) => void;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const g = gatherAt(t.get(), i, froms.get()[i] ?? { dx: 0, dy: 0 }, P, Motion.spring.pop, Motion.bezier.inOut);
    return {
      opacity: g.opacity,
      transform: [
        { perspective: P.standPerspective },
        { translateX: g.x },
        { translateY: g.y },
        { rotate: `${g.rotate}deg` },
        { scale: g.scale },
        { rotateX: `${g.rotateX}deg` },
      ],
    };
  });
  return (
    <View ref={nodeRef} collapsable={false}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}
