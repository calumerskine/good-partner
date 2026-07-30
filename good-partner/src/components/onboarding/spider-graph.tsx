import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Fonts } from "@/theme";
import { AppDimension } from "@/utils/sanity/types/app-config";
import { StyleSheet, View } from "react-native";
import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useEffect, useMemo, useState } from "react";

const CHART_PADDING = 48;
const LABEL_GAP = 16;
const MIN_CHART_RADIUS = 24;
const CHART_HEIGHT = 300;
/**
 * Skia cannot read Tailwind `dark:` vars, so the colours come from the theme's
 * hex mirror. They used to be a pair of hardcoded hexes that had drifted a
 * shade off the real content ink.
 *
 * The axes are a hairline in the border tone, not ink: drawn at full content
 * ink they were as heavy as the data line, so the shape the graph exists to
 * show read as one more spoke. Ink is the score polygon alone, over the same
 * soft accent the ruler uses.
 */
const CHART_COLORS = {
  light: {
    axis: Colors.light.border,
    stroke: Colors.light.content,
    fill: Colors.light.accentSoft,
    label: Colors.light.contentMuted,
  },
  dark: {
    axis: Colors.dark.border,
    stroke: Colors.dark.content,
    fill: Colors.dark.accentSoft,
    label: Colors.dark.contentMuted,
  },
} as const;

const AXES_DELAY = 120;
const AXES_DURATION = 520;
const LABELS_DELAY = AXES_DELAY + AXES_DURATION + 80;
const LABELS_DURATION = 480;
const LINE_DELAY = LABELS_DELAY + LABELS_DURATION + 80;
const LINE_DURATION = 880;

const easeOut = Easing.out(Easing.cubic);

export type SpiderGraphDimension = AppDimension & { answer?: number };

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

function buildAxisPath(
  centerX: number,
  centerY: number,
  axisEnds: { x: number; y: number }[],
) {
  const builder = Skia.PathBuilder.Make();
  for (const end of axisEnds) {
    builder.moveTo(centerX, centerY);
    builder.lineTo(end.x, end.y);
  }
  return builder.detach();
}

function DimensionLabel({
  name,
  left,
  top,
  index,
  count,
  progress,
  color,
}: {
  name: string;
  left: number;
  top: number;
  index: number;
  count: number;
  progress: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    const start = index / count;
    const end = (index + 1) / count;
    const opacity = interpolate(
      progress.value,
      [start, end],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(opacity, [0, 1], [8, 0]);
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <Animated.Text
      style={[styles.label, { left, top, color }, style]}
      pointerEvents="none"
    >
      {name}
    </Animated.Text>
  );
}

type SpiderGraphProps = {
  dimensions: SpiderGraphDimension[];
};

export function SpiderGraph({ dimensions }: SpiderGraphProps) {
  const scheme = useColorScheme();
  const chartColors =
    scheme === "dark" ? CHART_COLORS.dark : CHART_COLORS.light;

  const [chartSize, setChartSize] = useState({ width: 0, height: 0 });
  const width = chartSize.width;
  const height = chartSize.height;
  const count = dimensions.length;

  const axesProgress = useSharedValue(0);
  const labelsProgress = useSharedValue(0);
  const lineProgress = useSharedValue(0);

  const dimensionKey = dimensions.map((d) => d.id).join(",");

  useEffect(() => {
    axesProgress.value = 0;
    labelsProgress.value = 0;
    lineProgress.value = 0;

    axesProgress.value = withDelay(
      AXES_DELAY,
      withTiming(1, { duration: AXES_DURATION, easing: easeOut }),
    );
    labelsProgress.value = withDelay(
      LABELS_DELAY,
      withTiming(1, { duration: LABELS_DURATION, easing: easeOut }),
    );
    lineProgress.value = withDelay(
      LINE_DELAY,
      withTiming(1, { duration: LINE_DURATION, easing: easeOut }),
    );
  }, [axesProgress, dimensionKey, labelsProgress, lineProgress]);

  const layout = useMemo(() => {
    const centerX = width / 2;
    const centerY = height / 2;
    const chartRadius = Math.max(
      MIN_CHART_RADIUS,
      Math.min(width, height) / 2 - CHART_PADDING,
    );
    return { centerX, centerY, chartRadius };
  }, [width, height]);

  const scores = useMemo(
    () => dimensions.map((dimension) => (dimension.answer ?? 0) / 100),
    [dimensions],
  );

  const scoresShared = useSharedValue(scores);
  const chartShared = useSharedValue({
    centerX: layout.centerX,
    centerY: layout.centerY,
    chartRadius: layout.chartRadius,
    count,
  });

  useEffect(() => {
    scoresShared.value = scores;
  }, [scores, scoresShared]);

  useEffect(() => {
    chartShared.value = {
      centerX: layout.centerX,
      centerY: layout.centerY,
      chartRadius: layout.chartRadius,
      count,
    };
  }, [chartShared, count, layout]);

  const axisLayout = useMemo(() => {
    if (count === 0) return [];
    const { centerX, centerY, chartRadius } = layout;
    return dimensions.map((dimension, index) => {
      const angle = dimensionAngle(index, count);
      const axisEnd = polarPoint(centerX, centerY, chartRadius, angle);
      const labelAnchor = polarPoint(
        centerX,
        centerY,
        chartRadius + LABEL_GAP,
        angle,
      );
      return {
        id: dimension.id,
        name: dimension.name,
        axisEnd,
        labelX: labelAnchor.x - 60,
        labelY: labelAnchor.y - 10,
      };
    });
  }, [count, dimensions, layout]);

  const axisPath = useMemo(() => {
    if (count === 0) return null;
    const { centerX, centerY } = layout;
    return buildAxisPath(
      centerX,
      centerY,
      axisLayout.map((axis) => axis.axisEnd),
    );
  }, [axisLayout, count, layout]);

  const axisTrimEnd = useDerivedValue(() => axesProgress.value);

  const animatedPath = useDerivedValue(() => {
    "worklet";
    const {
      centerX,
      centerY,
      chartRadius,
      count: dimensionCount,
    } = chartShared.value;
    return buildSpiderPath(
      centerX,
      centerY,
      chartRadius,
      dimensionCount,
      scoresShared.value,
      lineProgress.value,
    );
  });

  const canRender = width > 0 && height > 0 && count >= 2 && axisPath != null;

  return (
    <View
      style={styles.chartContainer}
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setChartSize({ width: w, height: h });
      }}
    >
      {canRender ? (
        <>
          <Canvas style={StyleSheet.absoluteFill}>
            <Path
              path={axisPath}
              color={chartColors.axis}
              style="stroke"
              strokeWidth={1}
              start={0}
              end={axisTrimEnd}
            />
            <Path path={animatedPath} color={chartColors.fill} style="fill" />
            <Path
              path={animatedPath}
              color={chartColors.stroke}
              style="stroke"
              strokeWidth={2}
              start={0}
              end={1}
            />
          </Canvas>

          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {axisLayout.map((axis, index) => (
              <DimensionLabel
                key={axis.id}
                name={axis.name}
                left={axis.labelX}
                top={axis.labelY}
                index={index}
                count={count}
                progress={labelsProgress}
                color={chartColors.label}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chartContainer: {
    width: "100%",
    height: CHART_HEIGHT,
  },
  /**
   * `labelMono` from ThemedText, as a raw style — these are absolutely
   * positioned around the chart, so they cannot be `ThemedText`. They were the
   * only text in the app rendering in the platform system font: a bare
   * `fontWeight: "500"` with no family, which is San Francisco on iOS and
   * Roboto on Android.
   */
  label: {
    position: "absolute",
    width: 120,
    fontFamily: Fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    textAlign: "center",
  },
});
