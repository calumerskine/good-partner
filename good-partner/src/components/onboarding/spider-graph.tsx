import { BottomTabInset, Spacing } from "@/constants/theme";
import { AppDimension } from "@/utils/sanity/types/app-config";
import { ScrollView, StyleSheet, View } from "react-native";
import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { useWindowDimensions } from "react-native";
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
import { ThemedText } from "../themed-text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/use-theme";

const CHART_PADDING = 56;
const LABEL_GAP = 20;
const MIN_CHART_RADIUS = 24;

const TITLE_DURATION = 420;
const AXES_DELAY = 280;
const AXES_DURATION = 520;
const LABELS_DELAY = AXES_DELAY + AXES_DURATION + 80;
const LABELS_DURATION = 480;
const LINE_DELAY = LABELS_DELAY + LABELS_DURATION + 80;
const LINE_DURATION = 880;

const easeOut = Easing.out(Easing.cubic);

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

type DimensionWithAnswer = AppDimension & { answer?: number };

function DimensionLabel({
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
      style={[styles.label, { left, top }, style]}
      pointerEvents="none"
    >
      {name}
    </Animated.Text>
  );
}

export function SpiderGraph({
  title,
  subtitle,
  dimensions,
  navigation,
}: {
  title: string;
  subtitle?: string;
  dimensions: DimensionWithAnswer[];
  navigation: React.ReactNode;
}) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [chartSize, setChartSize] = useState({ width: 0, height: 0 });
  const width = chartSize.width || windowWidth;
  const height = chartSize.height || windowHeight;
  const count = dimensions.length;

  const titleProgress = useSharedValue(0);
  const axesProgress = useSharedValue(0);
  const labelsProgress = useSharedValue(0);
  const lineProgress = useSharedValue(0);

  useEffect(() => {
    titleProgress.value = 0;
    axesProgress.value = 0;
    labelsProgress.value = 0;
    lineProgress.value = 0;

    titleProgress.value = withTiming(1, {
      duration: TITLE_DURATION,
      easing: easeOut,
    });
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
  }, [axesProgress, labelsProgress, lineProgress, title, titleProgress]);

  const titleStyle = useAnimatedStyle(() => {
    const opacity = titleProgress.value;
    const translateY = interpolate(opacity, [0, 1], [14, 0]);
    return { opacity, transform: [{ translateY }] };
  });

  const layout = useMemo(() => {
    const centerX = width / 2;
    const centerY = height / 3;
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

  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };

  if (!canRender) {
    return <View style={styles.screen} />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentInsetAdjustmentBehavior="automatic"
        contentInset={{ top: insets.top, left: insets.left, right: insets.right }}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View style={[styles.header, titleStyle]}>
          <ThemedText type="subtitle">{title}</ThemedText>
          {subtitle ? (
            <ThemedText themeColor="textSecondary">{subtitle}</ThemedText>
          ) : null}
        </Animated.View>

        <View
          style={styles.chart}
          onLayout={(event) => {
            const { width: w, height: h } = event.nativeEvent.layout;
            setChartSize({ width: w, height: h });
          }}
        >
          <Canvas style={StyleSheet.absoluteFill}>
            <Path
              path={axisPath}
              color="#000000"
              style="stroke"
              strokeWidth={1.5}
              start={0}
              end={axisTrimEnd}
            />
            <Path
              path={animatedPath}
              color="#007AFF"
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
              />
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={[styles.nav, { paddingBottom: insets.bottom }]}>
        {navigation}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    gap: Spacing.two,
  },
  chart: {
    flex: 1,
  },
  nav: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  label: {
    position: "absolute",
    width: 120,
    color: "#000",
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
});
