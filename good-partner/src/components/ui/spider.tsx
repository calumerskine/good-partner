import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Canvas, Circle, DashPathEffect, Group, Path, Skia } from "@shopify/react-native-skia";
import Animated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Line } from "react-native-svg";
import { useSnapOnTouch } from "@/components/animation";
import { objectType, ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors, Families } from "@/theme";
import type { DimensionId, Scores } from "@/types/domain";
import { cn } from "@/utils/cn";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { Icon } from "./icon";
import { PartsMotion } from "./motion";
import { useOnNavy } from "./navy";
import {
  drawSignature,
  flagAnchor,
  nameAnchor,
  pointAt,
  polygon,
  spiderCues,
  spiderEnd,
  spiderPlan,
  stepSignature,
  stepValues,
  vertexRadius,
  webRadius,
} from "./spider-geometry";

export type SpiderProps = {
  /** Drawn in this order, clockwise from the top. */
  dimensions: { id: DimensionId; name: string }[];
  scores: Scores;
  /** 300. Results, Me, program moment 330; stage moment 290; Done strip 92; return baseline 84. */
  size?: number;
  /** True: names at the points. False is the small chart: no names, scores or flag. */
  labels?: boolean;
  /** False. Each score under its name (needs `labels`). */
  printed?: boolean;
  /** Drawn beside a printed score, only where > 0, and only with `gainLabel`. */
  gains?: Partial<Scores>;
  /** Formats a gain ("+6", from copy); without it no gain is drawn. */
  gainLabel?: (n: number) => string;
  /** The starting point, as a dashed outline at rest from the first frame. */
  ghost?: Scores | null;
  /** Names the ghost in a legend under the chart. */
  ghostLabel?: string;
  /** The one Start here marker: a ring on that point and a flag by its name. */
  mark?: DimensionId | null;
  markLabel?: string;
  /** That point travels from `from` to `to`; `scores[dimension]` is not drawn. */
  step?: { dimension: DimensionId; from: number; to: number } | null;
  /** Plays the draw when `active` is or turns true. Without it the chart is born whole. */
  draw?: boolean;
  /** True. Nothing plays while it is false. */
  active?: boolean;
  /** 0: ms after `active` turns true before the draw or the step starts. */
  delay?: number;
  /** The night ground's colours. Defaults to whether the chart is inside a navy context. */
  night?: boolean;
  /** The whole chart, said once (the six names and scores, and Start here, composed from copy by the caller). */
  accessibilityLabel: string;
};

const RING_STROKE = 2;
const RING_STROKE_SMALL = 1.5;
const LINE_STROKE = 3;
const LINE_STROKE_SMALL = 2;
const VERTEX_RIM = 2;
const FILL_OPACITY = 0.3;
const GHOST_STROKE = 2;
const GHOST_DASH = [4, 5];
const NAME_BOX = { width: 96, height: 16 };
const SCORE_ROW = { width: 140, height: 18 };
const FLAG_BOX = { width: 200, height: 22 };
const MARK_RING_GAP = 5;
const MARK_STROKE = 3;
const MOVED_RING_STROKE = 3;
/** The moved ring's opacity as it leaves. */
const RING_FROM_ALPHA = 0.9;

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

/**
 * What has played this session: `d:<scores>` for a draw, `s:<dim:from:to>` for a step. Module state on
 * purpose: it outlives the screen, and it is the session. A remount or a second visit shows the end state.
 */
const played = new Set<string>();

/** Dev only: lets the gallery's Replay play a draw or a step again. */
export function forgetSpiderPlays(): void {
  played.clear();
}

function hexagon(c: number, r: number) {
  const b = Skia.PathBuilder.Make();
  for (let i = 0; i < 6; i++) {
    const p = pointAt(i, r, c);
    if (i === 0) b.moveTo(p.x, p.y);
    else b.lineTo(p.x, p.y);
  }
  b.close();
  return b.detach();
}

function shapePath(values: number[], width: number, labels: boolean, scale: number) {
  "worklet";
  const c = width / 2;
  const pts = polygon(values, width, labels);
  const b = Skia.PathBuilder.Make();
  for (let i = 0; i < pts.length; i++) {
    const x = c + (pts[i].x - c) * scale;
    const y = c + (pts[i].y - c) * scale;
    if (i === 0) b.moveTo(x, y);
    else b.lineTo(x, y);
  }
  b.close();
  return b.detach();
}

/**
 * The one chart (05 §4.5): Results, Today's Done strip and stage moment, the Me tab, the paywall's return
 * baseline, the program moment. Skia draws the web, the shapes and the vertices from shared values; the names,
 * scores, gains, flag and legend are views over the canvas.
 *
 * Motion: the draw (`spider-draw`, the frozen `Motion.spider` phases, the shape landing with a little give)
 * and the step (the point travels and its printed score counts up, the vertex turns mint and pops, a ring leaves
 * it) run on one timeline (`spiderCues`). Each plays once a session. A touch-down on the chart, or anywhere in an
 * `ArrivalScope`, lands everything. Reduce Motion: the finished chart.
 */
export function Spider({
  dimensions,
  scores,
  size = 300,
  labels = true,
  printed = false,
  gains,
  gainLabel,
  ghost = null,
  ghostLabel,
  mark = null,
  markLabel,
  step = null,
  draw = false,
  active = true,
  delay = 0,
  night: nightProp,
  accessibilityLabel,
}: SpiderProps) {
  const onNavy = useOnNavy();
  const night = nightProp ?? onNavy;
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduceMotion = useReduceMotion();
  const [width, setWidth] = useState(0);

  const ids = dimensions.map((d) => d.id);
  const stepIndex = step ? ids.indexOf(step.dimension) : -1;
  const hasStep = step !== null && stepIndex >= 0;
  /** Where every point ends. */
  const finalValues = ids.map((id, i) => (hasStep && i === stepIndex && step ? step.to : (scores[id] ?? 0)));
  const drawKey = `d:${drawSignature(ids, finalValues)}`;
  const stepKey = hasStep && step ? `s:${stepSignature(step.dimension, step.from, step.to)}` : "";

  // Born whole: no draw asked for, Reduce Motion, or already played this session.
  const [drawDone] = useState(() => !draw || reduceMotion || played.has(drawKey));
  const [stepDone] = useState(() => !hasStep || reduceMotion || played.has(stepKey));

  const axes = useSharedValue(drawDone ? 1 : 0);
  const names = useSharedValue(drawDone ? 1 : 0);
  const line = useSharedValue(drawDone ? 1 : 0);
  const fill = useSharedValue(drawDone ? 1 : 0);
  const markIn = useSharedValue(drawDone ? 1 : 0);
  const travel = useSharedValue(stepDone ? 1 : 0);
  const turned = useSharedValue(stepDone ? 1 : 0);
  const pop = useSharedValue(1);
  const ring = useSharedValue(stepDone ? 1 : 0);
  const all = [axes, names, line, fill, markIn, travel, turned, pop, ring];
  // 1 from a play's start until its last cue ends (`spiderEnd`), else 0. A touch only lands a play under way: one before `active` (a tap on
  // Today before the Feedback closes) must not jump the step to its end.
  const running = useSharedValue(0);
  const skip = useSharedValue(0);

  // What this instance has started, so a re-render never restarts or cuts a play.
  const started = useRef<{ draw: string | null; step: string | null }>({ draw: null, step: null });
  const ready = width > 0;
  const hasMark = mark !== null && ids.includes(mark);

  useEffect(() => {
    if (!active || !ready) return;
    const drawPlan = spiderPlan({ wanted: draw, key: drawKey, startedKey: started.current.draw, played, reduceMotion });
    const stepPlan = spiderPlan({ wanted: hasStep, key: stepKey, startedKey: started.current.step, played, reduceMotion });
    if (draw) started.current.draw = drawKey;
    if (hasStep) started.current.step = stepKey;
    const land = (values: SharedValue<number>[]) => {
      for (const v of values) {
        cancelAnimation(v);
        v.set(1);
      }
    };
    // Played already (here or by another chart), or Reduce Motion: arrive at the end, never stay at the start.
    if (drawPlan === "land") land([axes, names, line, fill, markIn]);
    if (stepPlan === "land") land([travel, turned, pop, ring]);
    const playDraw = drawPlan === "play";
    const playStep = stepPlan === "play";
    if (!playDraw && !playStep) return;
    if (playDraw) played.add(drawKey);
    if (playStep) played.add(stepKey);
    const cues = spiderCues(
      { draw: playDraw, step: playStep, mark: hasMark, delay },
      Motion.spider,
      PartsMotion.spider.step,
      PartsMotion.spider.mark,
    );
    // Running until the last cue ends; a touch in that time lands everything.
    cancelAnimation(running);
    running.set(1);
    running.set(
      withDelay(
        spiderEnd(cues, Motion.spider, PartsMotion.spider.step, PartsMotion.spider.mark),
        withTiming(0, { duration: Motion.duration.instant }),
      ),
    );
    const { spider } = Motion;
    const timed = (v: SharedValue<number>, at: number | null, duration: number) => {
      if (at === null) return;
      v.set(0);
      v.set(withDelay(at, withTiming(1, { duration, easing: Motion.easing.out })));
    };
    timed(axes, cues.axes, spider.axes);
    timed(names, cues.labels, spider.labels);
    if (cues.line !== null) {
      // The shape lands: a spring with the lab's little give (overshoot comes from springs only).
      line.set(0);
      line.set(withDelay(cues.line, withSpring(1, PartsMotion.spider.land)));
    }
    timed(fill, cues.fill, spider.fill);
    timed(markIn, cues.mark, PartsMotion.spider.mark.ms);
    timed(travel, cues.step, PartsMotion.spider.step.ms);
    timed(ring, cues.ring, PartsMotion.spider.step.ringMs);
    if (cues.pop !== null) {
      turned.set(0);
      turned.set(withDelay(cues.pop, withTiming(1, { duration: Motion.duration.instant })));
      // The vertex keeps its size until its cue, then drops to `popFrom` and springs back: it lands.
      pop.set(
        withDelay(
          cues.pop,
          withSequence(
            withTiming(Motion.scale.popFrom, { duration: Motion.duration.instant }),
            withSpring(1, Motion.spring.pop),
          ),
        ),
      );
    }
    // Shared values are stable; the keys say when there is something new to play.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ready, drawKey, stepKey, draw, hasStep, hasMark, delay, reduceMotion]);

  // Gone: nothing keeps running on the UI thread, and no count calls back into a chart that has left.
  useEffect(
    () => () => {
      for (const v of [axes, names, line, fill, markIn, travel, turned, pop, ring, running]) cancelAnimation(v);
    },
    [axes, names, line, fill, markIn, travel, turned, pop, ring, running],
  );

  useSnapOnTouch([skip]);
  useAnimatedReaction(
    () => skip.get(),
    (now, before) => {
      if (now !== 1 || before === 1) return;
      skip.set(0);
      if (running.get() !== 1) return;
      for (const v of all) {
        cancelAnimation(v);
        v.set(1);
      }
      cancelAnimation(running);
      running.set(0);
    },
  );
  const snap = () => skip.set(1);

  const colors = Colors[scheme];
  const action = Families.action[scheme];
  const done = Families.done[scheme];
  const web = night ? colors.navyTrack : colors.border;
  const ghostColor = night ? colors.navyMuted : colors.contentMuted;
  // Dark's `ledge` is 2.4:1 on the card: the stroke is the face there, which clears 3:1 for a graphic.
  const stroke = night || scheme === "dark" ? action.face : action.ledge;
  const rim = night ? colors.navyInk : colors.card;
  const dot = vertexRadius(labels);
  const ringR = webRadius(width, labels);
  const c = width / 2;

  const web6 = useMemo(() => (ready ? hexagon(c, ringR) : null), [ready, c, ringR]);
  const webHalf = useMemo(() => (ready ? hexagon(c, ringR / 2) : null), [ready, c, ringR]);
  const spokes = useMemo(() => {
    if (!ready) return null;
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < 6; i++) {
      const p = pointAt(i, ringR, c);
      b.moveTo(c, c);
      b.lineTo(p.x, p.y);
    }
    return b.detach();
  }, [ready, c, ringR]);
  const ghostPath = useMemo(
    () => (ready && ghost ? shapePath(ids.map((id) => ghost[id] ?? 0), width, labels, 1) : null),
    // `ids` is derived from `dimensions`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, ghost, width, labels, dimensions],
  );

  const restValues = finalValues;
  const from = hasStep && step ? step.from : 0;
  const to = hasStep && step ? step.to : 0;
  const live = useDerivedValue(() =>
    hasStep ? stepValues(restValues, stepIndex, from, to, travel.get()) : restValues,
  );
  const shape = useDerivedValue(() => shapePath(live.get(), width, labels, line.get()));
  const fillOpacity = useDerivedValue(() => fill.get() * FILL_OPACITY);
  const strokeOpacity = useDerivedValue(() => (line.get() > 0 ? 1 : 0));

  const faces = ids.map((id) => Families[resolveDimension(id).family][scheme].face);
  const label = (i: number) => dimensions[i]?.name ?? "";

  return (
    <View className="items-center gap-[4px]" style={[styles.outer, { maxWidth: size }]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[styles.box, { maxWidth: size }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onTouchStart={snap}
      >
        {ready && web6 && webHalf && spokes ? (
          <View
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            <Canvas style={styles.canvas}>
              <Group opacity={axes}>
                <Path path={web6} color={web} style="stroke" strokeWidth={labels ? RING_STROKE : RING_STROKE_SMALL} strokeJoin="round" />
                <Path path={webHalf} color={web} style="stroke" strokeWidth={labels ? RING_STROKE : RING_STROKE_SMALL} strokeJoin="round" />
              </Group>
              <Path path={spokes} color={web} style="stroke" strokeWidth={labels ? RING_STROKE : RING_STROKE_SMALL} start={0} end={axes} />
              {ghostPath ? (
                <Path path={ghostPath} color={ghostColor} style="stroke" strokeWidth={GHOST_STROKE} strokeJoin="round">
                  <DashPathEffect intervals={GHOST_DASH} />
                </Path>
              ) : null}
              <Path path={shape} color={action.face} style="fill" opacity={fillOpacity} />
              <Path
                path={shape}
                color={stroke}
                style="stroke"
                strokeWidth={labels ? LINE_STROKE : LINE_STROKE_SMALL}
                strokeJoin="round"
                opacity={strokeOpacity}
              />
              {ids.map((id, i) => (
                <Vertex
                  key={id}
                  index={i}
                  width={width}
                  labels={labels}
                  dot={dot}
                  face={faces[i]}
                  rim={rim}
                  live={live}
                  line={line}
                  moved={hasStep && i === stepIndex}
                  doneFace={done.face}
                  doneLedge={done.ledge}
                  turned={turned}
                  pop={pop}
                  ring={ring}
                />
              ))}
              {hasMark ? (
                <MarkRing
                  index={ids.indexOf(mark as DimensionId)}
                  width={width}
                  labels={labels}
                  radius={dot + MARK_RING_GAP}
                  color={action.face}
                  live={live}
                  markIn={markIn}
                />
              ) : null}
            </Canvas>
            {labels
              ? ids.map((id, i) => (
                  <PointText
                    key={id}
                    index={i}
                    width={width}
                    printed={printed}
                    night={night}
                    name={label(i)}
                    score={scores[id] ?? 0}
                    gain={printed && gainLabel && (gains?.[id] ?? 0) > 0 ? gainLabel(gains?.[id] ?? 0) : null}
                    count={hasStep && i === stepIndex ? { from, to, travel, done: stepDone, key: stepKey } : null}
                    names={names}
                  />
                ))
              : null}
            {labels && hasMark && markLabel ? (
              <Flag index={ids.indexOf(mark as DimensionId)} width={width} label={markLabel} markIn={markIn} />
            ) : null}
          </View>
        ) : null}
      </View>
      {ghost && ghostLabel ? <GhostLegend label={ghostLabel} color={ghostColor} night={night} /> : null}
    </View>
  );
}

/** A dot at a score in its dimension's face, rimmed. The moved one turns mint, pops, and sends a ring out. */
function Vertex({
  index,
  width,
  labels,
  dot,
  face,
  rim,
  live,
  line,
  moved,
  doneFace,
  doneLedge,
  turned,
  pop,
  ring,
}: {
  index: number;
  width: number;
  labels: boolean;
  dot: number;
  face: string;
  rim: string;
  live: SharedValue<number[]>;
  line: SharedValue<number>;
  moved: boolean;
  doneFace: string;
  doneLedge: string;
  turned: SharedValue<number>;
  pop: SharedValue<number>;
  ring: SharedValue<number>;
}) {
  const at = useDerivedValue(() => {
    const c = width / 2;
    const p = pointAt(index, (webRadius(width, labels) * (live.get()[index] ?? 0)) / 100, c);
    const s = line.get();
    return { x: c + (p.x - c) * s, y: c + (p.y - c) * s };
  });
  const cx = useDerivedValue(() => at.get().x);
  const cy = useDerivedValue(() => at.get().y);
  const shown = useDerivedValue(() => (line.get() > 0 ? 1 : 0));
  const scale = useDerivedValue(() => (moved ? pop.get() : 1));
  const rimR = useDerivedValue(() => (dot + VERTEX_RIM / 2) * scale.get());
  const faceR = useDerivedValue(() => (dot - VERTEX_RIM / 2) * scale.get());
  const mint = useDerivedValue(() => (moved ? turned.get() : 0));
  const ringR = useDerivedValue(() => dot * (1 + (PartsMotion.spider.step.ringScale - 1) * ring.get()));
  const ringAlpha = useDerivedValue(() => {
    const p = ring.get();
    return moved && p > 0 && p < 1 ? RING_FROM_ALPHA * (1 - p) : 0;
  });
  return (
    <Group opacity={shown}>
      {moved ? (
        <Circle cx={cx} cy={cy} r={ringR} color={doneLedge} style="stroke" strokeWidth={MOVED_RING_STROKE} opacity={ringAlpha} />
      ) : null}
      <Circle cx={cx} cy={cy} r={rimR} color={rim} />
      <Circle cx={cx} cy={cy} r={faceR} color={face} />
      {moved ? <Circle cx={cx} cy={cy} r={faceR} color={doneFace} opacity={mint} /> : null}
    </Group>
  );
}

/** The Start here ring round the marked vertex: rises and fades in at the mark's cue. */
function MarkRing({
  index,
  width,
  labels,
  radius,
  color,
  live,
  markIn,
}: {
  index: number;
  width: number;
  labels: boolean;
  radius: number;
  color: string;
  live: SharedValue<number[]>;
  markIn: SharedValue<number>;
}) {
  const cx = useDerivedValue(() => pointAt(index, (webRadius(width, labels) * (live.get()[index] ?? 0)) / 100, width / 2).x);
  const cy = useDerivedValue(
    () =>
      pointAt(index, (webRadius(width, labels) * (live.get()[index] ?? 0)) / 100, width / 2).y +
      (1 - markIn.get()) * PartsMotion.spider.mark.rise,
  );
  return <Circle cx={cx} cy={cy} r={radius} color={color} style="stroke" strokeWidth={MARK_STROKE} opacity={markIn} />;
}

/** A point's name and, printed, its score and gain: fades in and rises `nudge`, point by point. */
function PointText({
  index,
  width,
  printed,
  night,
  name,
  score,
  gain,
  count,
  names,
}: {
  index: number;
  width: number;
  printed: boolean;
  night: boolean;
  name: string;
  score: number;
  gain: string | null;
  count: { from: number; to: number; travel: SharedValue<number>; done: boolean; key: string } | null;
  names: SharedValue<number>;
}) {
  const a = nameAnchor(index, width, printed);
  const style = useAnimatedStyle(() => {
    const opacity = interpolate(names.get(), [index / 6, (index + 1) / 6], [0, 1], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY: (1 - opacity) * Motion.distance.nudge }] };
  });
  const nameY = a.y - (printed ? 8 : 0);
  const scoreY = a.y + 9;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <View
        style={[
          styles.abs,
          { left: a.x - NAME_BOX.width / 2, top: nameY - NAME_BOX.height / 2, width: NAME_BOX.width, height: NAME_BOX.height },
        ]}
      >
        <ThemedText
          allowFontScaling={false}
          numberOfLines={1}
          className={cn(
            "text-center",
            objectType.chartName,
            night ? "text-navy-muted dark:text-navy-muted-dark" : "text-content-muted dark:text-content-muted-dark",
          )}
        >
          {name}
        </ThemedText>
      </View>
      {printed ? (
        <View
          style={[
            styles.abs,
            styles.scoreRow,
            { left: a.x - SCORE_ROW.width / 2, top: scoreY - SCORE_ROW.height / 2, width: SCORE_ROW.width, height: SCORE_ROW.height },
          ]}
        >
          {count ? (
            <CountUp key={count.key} from={count.from} to={count.to} travel={count.travel} done={count.done} night={night} />
          ) : (
            <ThemedText allowFontScaling={false} className={cn(objectType.chartScore, night ? INK_NIGHT : INK)}>
              {score}
            </ThemedText>
          )}
          {gain ? (
            <ThemedText
              allowFontScaling={false}
              className={cn(objectType.chartGain, night ? "text-done-face dark:text-done-face-dark" : "text-success dark:text-success-dark")}
            >
              {gain}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </Animated.View>
  );
}

const INK = "text-content dark:text-content-dark";
const INK_NIGHT = "text-navy-ink dark:text-navy-ink-dark";

/**
 * `count-up`: the moved score in whole numbers, `from` to `to`, with the point's travel. The number is the
 * input's native text, written on the UI thread; once it has landed it becomes plain text, so a re-render
 * cannot hand the input its first text back. Sized by an invisible copy of the final figure.
 */
function CountUp({
  from,
  to,
  travel,
  done,
  night,
}: {
  from: number;
  to: number;
  travel: SharedValue<number>;
  done: boolean;
  night: boolean;
}) {
  const [counted, setCounted] = useState(done);
  useAnimatedReaction(
    () => travel.get() >= 1,
    (now, before) => {
      if (now && !before) scheduleOnRN(setCounted, true);
    },
  );
  const props = useAnimatedProps(
    () => ({ text: String(Math.round(from + (to - from) * travel.get())) }) as unknown as TextInputProps,
  );
  const cls = cn(objectType.chartScore, night ? INK_NIGHT : INK);
  if (counted) {
    return (
      <ThemedText allowFontScaling={false} className={cls}>
        {to}
      </ThemedText>
    );
  }
  return (
    <View>
      <ThemedText allowFontScaling={false} className={cls} style={styles.hidden}>
        {Math.max(from, to)}
      </ThemedText>
      <AnimatedTextInput
        editable={false}
        defaultValue={String(from)}
        animatedProps={props}
        allowFontScaling={false}
        underlineColorAndroid="transparent"
        className={cls}
        // `textAlign` stays inline: react-native-css maps a className alignment on a TextInput and throws.
        style={styles.countInput}
      />
    </View>
  );
}

/** The Start here flag: a lavender pill by the name, rising in with the mark ring. */
function Flag({
  index,
  width,
  label,
  markIn,
}: {
  index: number;
  width: number;
  label: string;
  markIn: SharedValue<number>;
}) {
  const a = flagAnchor(index, width);
  const style = useAnimatedStyle(() => ({
    opacity: markIn.get(),
    transform: [{ translateY: (1 - markIn.get()) * PartsMotion.spider.mark.rise }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.abs,
        { left: a.x - FLAG_BOX.width / 2, top: a.y - FLAG_BOX.height / 2, width: FLAG_BOX.width, height: FLAG_BOX.height },
        styles.flagBox,
        style,
      ]}
    >
      <View className="h-[22px] flex-row items-center gap-[3px] rounded-[11px] bg-action-ledge pl-[8px] pr-[10px] dark:bg-action-ledge-dark">
        <Icon name="star" size={14} color={Colors.light.navyInk} />
        <ThemedText allowFontScaling={false} numberOfLines={1} className={cn(objectType.chartFlag, "text-navy-ink dark:text-navy-ink-dark")}>
          {label}
        </ThemedText>
      </View>
    </Animated.View>
  );
}

/** Under the chart: the dashed outline, named. Read by a screen reader as its own line. */
function GhostLegend({ label, color, night }: { label: string; color: string; night: boolean }): ReactNode {
  return (
    <View className="flex-row items-center gap-[8px]">
      <Svg width={22} height={2}>
        <Line x1={0} y1={1} x2={22} y2={1} stroke={color} strokeWidth={2} strokeDasharray={GHOST_DASH} />
      </Svg>
      <ThemedText type="meta" className={night ? "text-navy-muted dark:text-navy-muted-dark" : undefined}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { alignSelf: "center", width: "100%" },
  /** A square at most `size` wide, centred; what is drawn outside it (the names) still shows. */
  box: { width: "100%", aspectRatio: 1, alignSelf: "center", overflow: "visible" },
  canvas: { flex: 1, overflow: "visible" },
  abs: { position: "absolute" },
  scoreRow: { flexDirection: "row", justifyContent: "center", alignItems: "baseline", gap: 5 },
  flagBox: { alignItems: "center" },
  hidden: { opacity: 0 },
  countInput: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 0,
    includeFontPadding: false,
    textAlign: "center",
  },
});
