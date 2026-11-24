import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas, Circle, Path, Skia } from "@shopify/react-native-skia";
import Animated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors, Families } from "@/theme";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import { resolveDimension } from "@/utils/theme/dimension-style";

/** The reference draws the chart on a 300 box: the web is 30% of it, labels 26 beyond. */
const CHART_SIZE = 300;
const WEB_RATIO = 0.3;
const LABEL_GAP = 26;
const LABEL_WIDTH = 96;
const LABEL_HEIGHT = 16;
const RING_STROKE = 2;
const LINE_STROKE = 3;
const VERTEX_RADIUS = 6;
const VERTEX_RIM = 2;
/** The shape's wash over the web: the face at this alpha. */
const FILL_OPACITY = 0.3;

export type SpiderGraphDimension = AppDimension & { answer?: number };

/**
 * `spider-draw` plays once per session per set of scores — a repeat focus, or
 * the region mounting again, draws the finished chart. Module state on purpose:
 * it outlives the screen, and it is the session.
 */
let playedFor: string | null = null;

function dimensionAngle(index: number, count: number) {
  "worklet";
  return -Math.PI / 2 + ((Math.PI * 2) / count) * index;
}

function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  "worklet";
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

function buildSpiderPath(
  centerX: number,
  centerY: number,
  chartRadius: number,
  count: number,
  scores: number[],
  progress: number,
) {
  "worklet";
  const builder = Skia.PathBuilder.Make();
  if (count < 2 || chartRadius <= 0) {
    return builder.detach();
  }

  for (let index = 0; index < count; index++) {
    const angle = dimensionAngle(index, count);
    const normalizedScore = scores[index] ?? 0;
    const currentRadius = normalizedScore * chartRadius * progress;
    const { x, y } = polarPoint(centerX, centerY, currentRadius, angle);

    if (index === 0) {
      builder.moveTo(x, y);
    } else {
      builder.lineTo(x, y);
    }
  }

  builder.close();
  return builder.detach();
}

function buildRingPath(
  centerX: number,
  centerY: number,
  radius: number,
  count: number,
) {
  const builder = Skia.PathBuilder.Make();
  for (let index = 0; index < count; index++) {
    const { x, y } = polarPoint(centerX, centerY, radius, dimensionAngle(index, count));
    if (index === 0) {
      builder.moveTo(x, y);
    } else {
      builder.lineTo(x, y);
    }
  }
  builder.close();
  return builder.detach();
}

function buildSpokePath(
  centerX: number,
  centerY: number,
  spokeEnds: { x: number; y: number }[],
) {
  const builder = Skia.PathBuilder.Make();
  for (const end of spokeEnds) {
    builder.moveTo(centerX, centerY);
    builder.lineTo(end.x, end.y);
  }
  return builder.detach();
}

/** One dimension's name beside its spoke: fades in and rises `nudge`, in turn. */
function AxisLabel({
  name,
  left,
  top,
  index,
  count,
  progress,
}: {
  name: string;
  left: number;
  top: number;
  index: number;
  count: number;
  progress: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const opacity = interpolate(
      progress.get(),
      [index / count, (index + 1) / count],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(opacity, [0, 1], [Motion.distance.nudge, 0]);
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.label, { left, top }, style]}
    >
      <ThemedText
        allowFontScaling={false}
        numberOfLines={1}
        className="text-center text-[11px] leading-[16px] tracking-[0.8px] font-gabarito-semi-bold text-content-muted dark:text-content-muted-dark"
      >
        {name}
      </ThemedText>
    </Animated.View>
  );
}

/** The dot at a score, in its dimension's colour, riding out with the line. */
function Vertex({
  index,
  face,
  rim,
  chart,
  scores,
  progress,
}: {
  index: number;
  face: string;
  rim: string;
  chart: SharedValue<{ centerX: number; centerY: number; chartRadius: number; count: number }>;
  scores: SharedValue<number[]>;
  progress: SharedValue<number>;
}) {
  const cx = useDerivedValue(() => {
    const { centerX, centerY, chartRadius, count } = chart.get();
    const radius = (scores.get()[index] ?? 0) * chartRadius * progress.get();
    return polarPoint(centerX, centerY, radius, dimensionAngle(index, count)).x;
  });
  const cy = useDerivedValue(() => {
    const { centerX, centerY, chartRadius, count } = chart.get();
    const radius = (scores.get()[index] ?? 0) * chartRadius * progress.get();
    return polarPoint(centerX, centerY, radius, dimensionAngle(index, count)).y;
  });
  const opacity = useDerivedValue(() => progress.get());

  return (
    <>
      <Circle cx={cx} cy={cy} r={VERTEX_RADIUS + VERTEX_RIM / 2} color={rim} opacity={opacity} />
      <Circle cx={cx} cy={cy} r={VERTEX_RADIUS - VERTEX_RIM / 2} color={face} opacity={opacity} />
    </>
  );
}

type SpiderGraphProps = {
  dimensions: SpiderGraphDimension[];
  /** Whether the chart is on screen. The draw starts when this becomes true,
   *  not on mount: Profile stays mounted while the camera is elsewhere. */
  active?: boolean;
  /** Held before the first phase, for a screen that rises around the chart. */
  startDelay?: number;
  /** What a screen reader says for the whole chart: the six values, from copy. */
  accessibilityLabel?: string;
};

export function SpiderGraph({
  dimensions,
  active = true,
  startDelay = 0,
  accessibilityLabel,
}: SpiderGraphProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = Colors[scheme];
  const action = Families.action[scheme];
  const reduceMotion = useReduceMotion();

  const [chartSize, setChartSize] = useState(0);
  const count = dimensions.length;
  // The same scores draw once a session; new scores draw again.
  const signature = dimensions.map((d) => `${d.id}:${d.answer ?? 0}`).join(",");

  // A chart already drawn this session (or under Reduce Motion) is born whole.
  const [initial] = useState(() => (reduceMotion || playedFor === signature ? 1 : 0));
  const axesProgress = useSharedValue(initial);
  const labelsProgress = useSharedValue(initial);
  const lineProgress = useSharedValue(initial);
  const fillProgress = useSharedValue(initial);

  const ready = chartSize > 0 && count >= 2;

  useEffect(() => {
    if (!active || !ready) return;
    if (reduceMotion || playedFor === signature) {
      axesProgress.set(1);
      labelsProgress.set(1);
      lineProgress.set(1);
      fillProgress.set(1);
      playedFor = signature;
      return;
    }
    playedFor = signature;
    const { spider } = Motion;
    const easing = Motion.easing.out;
    axesProgress.set(0);
    labelsProgress.set(0);
    lineProgress.set(0);
    fillProgress.set(0);
    axesProgress.set(withDelay(startDelay, withTiming(1, { duration: spider.axes, easing })));
    labelsProgress.set(
      withDelay(startDelay + spider.labelsAt, withTiming(1, { duration: spider.labels, easing })),
    );
    lineProgress.set(
      withDelay(startDelay + spider.lineAt, withTiming(1, { duration: spider.line, easing })),
    );
    fillProgress.set(
      withDelay(startDelay + spider.fillAt, withTiming(1, { duration: spider.fill, easing })),
    );
  }, [
    active,
    ready,
    reduceMotion,
    signature,
    startDelay,
    axesProgress,
    labelsProgress,
    lineProgress,
    fillProgress,
  ]);

  // A touch-down snaps the draw to its end (catalogue: interrupt / skip).
  const snap = () => {
    cancelAnimation(axesProgress);
    cancelAnimation(labelsProgress);
    cancelAnimation(lineProgress);
    cancelAnimation(fillProgress);
    axesProgress.set(1);
    labelsProgress.set(1);
    lineProgress.set(1);
    fillProgress.set(1);
  };

  const layout = useMemo(() => {
    const centerX = chartSize / 2;
    const centerY = chartSize / 2;
    return { centerX, centerY, chartRadius: chartSize * WEB_RATIO };
  }, [chartSize]);

  const scores = useMemo(
    () => dimensions.map((dimension) => (dimension.answer ?? 0) / 100),
    [dimensions],
  );

  const scoresShared = useSharedValue(scores);
  const chartShared = useSharedValue({ ...layout, count });

  useEffect(() => {
    scoresShared.set(scores);
  }, [scores, scoresShared]);

  useEffect(() => {
    chartShared.set({ ...layout, count });
  }, [chartShared, count, layout]);

  const axisLayout = useMemo(() => {
    if (count === 0) return [];
    const { centerX, centerY, chartRadius } = layout;
    return dimensions.map((dimension, index) => {
      const angle = dimensionAngle(index, count);
      const labelAnchor = polarPoint(centerX, centerY, chartRadius + LABEL_GAP, angle);
      return {
        id: dimension.id,
        name: dimension.name,
        spokeEnd: polarPoint(centerX, centerY, chartRadius, angle),
        labelX: labelAnchor.x - LABEL_WIDTH / 2,
        labelY: labelAnchor.y - LABEL_HEIGHT / 2,
        face: Families[resolveDimension(dimension.id).family][scheme].face,
      };
    });
  }, [count, dimensions, layout, scheme]);

  const spokePath = useMemo(() => {
    if (!ready) return null;
    return buildSpokePath(
      layout.centerX,
      layout.centerY,
      axisLayout.map((axis) => axis.spokeEnd),
    );
  }, [axisLayout, layout, ready]);

  const outerRing = useMemo(
    () =>
      ready ? buildRingPath(layout.centerX, layout.centerY, layout.chartRadius, count) : null,
    [count, layout, ready],
  );
  const innerRing = useMemo(
    () =>
      ready ? buildRingPath(layout.centerX, layout.centerY, layout.chartRadius / 2, count) : null,
    [count, layout, ready],
  );

  const spokeTrim = useDerivedValue(() => axesProgress.get());
  const ringOpacity = useDerivedValue(() => axesProgress.get());
  const fillOpacity = useDerivedValue(() => fillProgress.get() * FILL_OPACITY);

  const shapePath = useDerivedValue(() => {
    const { centerX, centerY, chartRadius, count: dimensionCount } = chartShared.get();
    return buildSpiderPath(
      centerX,
      centerY,
      chartRadius,
      dimensionCount,
      scoresShared.get(),
      lineProgress.get(),
    );
  });

  // Dark's `ledge` is 2.4:1 on the card: the stroke is the face there, which
  // clears 3:1 for a graphic.
  const lineColor = scheme === "dark" ? action.face : action.ledge;

  return (
    <View
      accessible={accessibilityLabel != null}
      accessibilityRole={accessibilityLabel != null ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
      style={styles.chartContainer}
      onLayout={(event) => setChartSize(event.nativeEvent.layout.width)}
      onTouchStart={snap}
    >
      {ready && spokePath && outerRing && innerRing ? (
        <>
          <Canvas style={StyleSheet.absoluteFill}>
            <Path
              path={outerRing}
              color={colors.border}
              style="stroke"
              strokeWidth={RING_STROKE}
              strokeJoin="round"
              opacity={ringOpacity}
            />
            <Path
              path={innerRing}
              color={colors.border}
              style="stroke"
              strokeWidth={RING_STROKE}
              strokeJoin="round"
              opacity={ringOpacity}
            />
            <Path
              path={spokePath}
              color={colors.border}
              style="stroke"
              strokeWidth={RING_STROKE}
              start={0}
              end={spokeTrim}
            />
            <Path path={shapePath} color={action.face} style="fill" opacity={fillOpacity} />
            <Path
              path={shapePath}
              color={lineColor}
              style="stroke"
              strokeWidth={LINE_STROKE}
              strokeJoin="round"
              opacity={lineProgress}
            />
            {axisLayout.map((axis, index) => (
              <Vertex
                key={axis.id}
                index={index}
                face={axis.face}
                rim={colors.canvas}
                chart={chartShared}
                scores={scoresShared}
                progress={lineProgress}
              />
            ))}
          </Canvas>

          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {axisLayout.map((axis, index) => (
              <AxisLabel
                key={axis.id}
                name={axis.name}
                left={axis.labelX}
                top={axis.labelY}
                index={index}
                count={count}
                progress={labelsProgress}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** A square at most 300 wide, centred in its card. */
  chartContainer: {
    width: "100%",
    maxWidth: CHART_SIZE,
    aspectRatio: 1,
    alignSelf: "center",
  },
  label: {
    position: "absolute",
    width: LABEL_WIDTH,
    height: LABEL_HEIGHT,
  },
});
