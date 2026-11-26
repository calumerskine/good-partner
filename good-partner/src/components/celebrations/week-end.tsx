import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useOptionalStage } from "@/components/stage/stage";
import { useClip } from "@/components/stage/use-clip";
import { PopupPage } from "@/components/table/popup-page";
import { WeekBadge } from "@/components/table/week-badge";
import { fileAt, riseAt, weekCues } from "@/components/table/week-pose";
import { ThemedText } from "@/components/themed-text";
import { Board } from "@/components/ui/board";
import { Tile } from "@/components/ui/tile";
import { Motion } from "@/constants/motion";
import { ScreenGutter } from "@/theme";
import { haptics } from "@/utils/haptics";
import type { TileState } from "@/utils/program/tile-state";

const W = Motion.week;
const CURVES = { out: Motion.bezier.out, in: Motion.bezier.in, inOut: Motion.bezier.inOut };
const CUES = weekCues(W);
const TICKS = { tick0: 0, tick1: 1, tick2: 2, tick3: 3, tick4: 4 } as const;

type WeekEndProps = {
  /** "Program · your board". */
  overline: string;
  leadDimensionId: string | null;
  /** The week just kept: its row is the one filed. */
  week: number;
  /** "W2". */
  badge: string;
  heading: string;
  body: string;
  board: {
    day: number;
    keptToday: boolean;
    totalDays: number;
    tileLabel: (day: number, state: TileState) => string;
    weekLabel: (week: number) => string;
  };
  /** Play `celebrate-week` from the drop; otherwise it is drawn at rest. */
  play?: boolean;
  /** Continue was pressed: whatever has not landed lands now. */
  settle?: boolean;
  /** Touches inside this many ms of the start are ignored (a chained week: rule 15). */
  guardMs?: number;
};

const measure = (node: View | null) =>
  new Promise<{ cx: number; cy: number } | null>((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve(w > 0 ? { cx: x + w / 2, cy: y + h / 2 } : null));
  });

/**
 * `celebrate-week` on the board one screen below Today (`r-board`), ending in
 * Task 18's rest state: the pop-up page open on the program's lead tile, the
 * week badge beside "Week 2 kept", and the board with the week's row filed.
 *
 * With `play`, one clip (`Motion.week`) from the camera's drop: the closed
 * page rises out of the week's row, hinges open, the lead tile pops
 * (`success`), the figures stand, one light sweep, the week's five tiles are
 * filed (`tick(0..4)`), the badge drops. A touch anywhere on the board skips
 * it (the drop with it; `success` once if it has not fired); Continue (the
 * scene's footer) settles it and pans back up. Reduce Motion: the camera
 * cuts, the end state fades in over 100 ms, `success` once, no ticks.
 *
 * The board is not pressable here: the kept-day sheet belongs to the table,
 * not to a celebration.
 */
export function WeekEnd({
  overline,
  leadDimensionId,
  week,
  badge,
  heading,
  body,
  board,
  play = false,
  settle = false,
  guardMs = 0,
}: WeekEndProps) {
  const { width } = useWindowDimensions();
  const stage = useOptionalStage();
  const from = useSharedValue({ dx: 0, dy: 0 });
  const tileRef = useRef<View>(null);
  const anchorRef = useRef<View>(null);

  const clip = useClip({
    duration: W.end,
    startAtEnd: !play,
    cues: CUES,
    // Skip and Reduce Motion: `success` once; the tick ladder is dropped.
    peaks: ["success"],
    guardMs,
    onCue: (id) => {
      if (id === "success") haptics.success();
      else if (id in TICKS) haptics.tick(TICKS[id as keyof typeof TICKS]);
    },
  });

  // Laid out first, so the row the page rises from can be measured.
  const start = useEffectEvent(async () => {
    const [row, tile] = await Promise.all([measure(anchorRef.current), measure(tileRef.current)]);
    if (row && tile) from.set({ dx: row.cx - tile.cx, dy: row.cy - tile.cy });
    clip.play();
    // Continue landed it before it could start: straight to rest, `success` once.
    if (settle) clip.skip();
  });
  useEffect(() => {
    if (!play) return;
    const frame = requestAnimationFrame(() => {
      void start();
    });
    return () => cancelAnimationFrame(frame);
  }, [play]);

  const land = useEffectEvent(() => {
    if (clip.playing) clip.skip();
  });
  useEffect(() => {
    if (settle) land();
  }, [settle]);

  const onTouchStart = () => {
    if (!clip.playing || clip.guarded()) return;
    stage?.snap();
    clip.skip();
  };

  const t = clip.t;
  const content = (
    <View className="gap-[18px]">
      <ThemedText type="overline" className="text-content-muted dark:text-content-muted-dark">
        {overline}
      </ThemedText>
      <PopupPage
        dimensionId={leadDimensionId}
        width={width - ScreenGutter * 2}
        motion={{ t, from, style: W.style }}
        tileRef={tileRef}
      />
      <View className="flex-row items-center gap-[14px]">
        <WeekBadge label={badge} t={t} />
        <View className="flex-1 gap-[4px]">
          <RiseLine t={t} at={W.pop + W.text.title}>
            <ThemedText type="heading" accessibilityRole="header">
              {heading}
            </ThemedText>
          </RiseLine>
          {body ? (
            <RiseLine t={t} at={W.pop + W.text.line}>
              <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
                {body}
              </ThemedText>
            </RiseLine>
          ) : null}
        </View>
      </View>
      <Board
        {...board}
        filing={{
          week,
          anchor: anchorRef,
          wrap: (i, day, tile) => (
            <Filed t={t} index={i} day={day}>
              {tile}
            </Filed>
          ),
        }}
      />
    </View>
  );

  return (
    <ScreenShell>
      <View className="flex-1" onTouchStart={onTouchStart}>
        {play && clip.reduced ? (
          <Animated.View entering={FadeIn.duration(Motion.reduce.fade)}>{content}</Animated.View>
        ) : (
          content
        )}
      </View>
    </ScreenShell>
  );
}

/** `content-rise` on the week's clock: the line only rises, it never turns. */
function RiseLine({ t, at, children }: { t: SharedValue<number>; at: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const r = riseAt(t.get(), at, W, CURVES);
    return { opacity: r.opacity, transform: [{ translateY: r.y }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * One of the week's five tiles being filed: the plain tile until its turn,
 * then the kept tile popping in on `spring-pop` (`kept-flip`).
 */
function Filed({
  t,
  index,
  day,
  children,
}: {
  t: SharedValue<number>;
  index: number;
  day: number;
  children: ReactNode;
}) {
  const after = useAnimatedStyle(() => {
    const f = fileAt(t.get(), index, W, Motion.spring.pop);
    return { opacity: f.filed ? 1 : 0, transform: [{ translateY: f.y }, { scale: f.scale }] };
  });
  const before = useAnimatedStyle(() => ({
    opacity: fileAt(t.get(), index, W, Motion.spring.pop).filed ? 0 : 1,
  }));
  return (
    <View>
      <Animated.View style={after}>{children}</Animated.View>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, before]}
      >
        <Tile day={day} state="future" size="board" />
      </Animated.View>
    </View>
  );
}
