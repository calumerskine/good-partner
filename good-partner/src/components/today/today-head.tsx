import { View } from "react-native";
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Ledge } from "@/components/ui/ledge";
import { StageTiles } from "@/components/ui/stage-tiles";
import type { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { Colors } from "@/theme";
import { stageTitle } from "@/utils/content/format";
import { fill } from "@/utils/fill";
import type { Position, TileState } from "@/utils/loop/types";
import type { Program } from "@/utils/sanity/types/program";
import { TodayMotion } from "./motion";
import { riseIn } from "./rise";

type TodayHeadProps = {
  program: Program;
  position: Position;
  /** The tile Did it has just landed on: it keeps today's ring for `justDelay`, then turns mint, once. */
  justDone?: number | null;
  justDelay?: number;
  /** The tile whose ring pulses once (`today-ring-pulse`), `pulseDelay` ms after it is given. */
  pulse?: number | null;
  pulseDelay?: number;
  /** The arrive deal: the header rises in reading order. */
  arrive?: boolean;
  onPill(): void;
  onDoneTile(n: number): void;
};

/** The spoken label of a tile, from the tile lines Today shares with the program screen. */
export function tileLabel(
  lines: Copy["today"]["position"],
  n: number,
  state: TileState,
): string {
  const line =
    state === "done"
      ? lines.tileDone
      : state === "current"
        ? lines.tileCurrent
        : lines.tileLater;
  return fill(line, { n, total: 20 });
}

/**
 * Today's header (`todayHeadR1`, 07 §4.1): the program as a pill that opens the program screen, the stage of the
 * card on screen as the title, its intent, and the stage's five tiles; a done tile opens that action's sheet. The
 * same in every state. On the arrive deal it rises in reading order, the tiles as one block; when One more today
 * crosses a stage the title cross-fades.
 */
export function TodayHead({
  program,
  position,
  justDone = null,
  justDelay = 0,
  pulse = null,
  pulseDelay = 0,
  arrive = false,
  onPill,
  onDoneTile,
}: TodayHeadProps) {
  const copy = useCopy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const stage = program.stages[position.stage - 1];
  const title = stageTitle(copy, position.stage, stage.theme);
  const at = TodayMotion.head.at;
  return (
    <View className="gap-[14px]">
      <Animated.View
        entering={arrive ? riseIn(at.pill) : undefined}
        className="flex-row"
        style={{ paddingRight: 92 }}
      >
        <Ledge
          family="neutral"
          tone="soft"
          depth="sm"
          radius="card"
          fit
          onPress={onPill}
          accessibilityRole="button"
          accessibilityLabel={program.name}
          accessibilityHint={copy.today.position.pillHint}
          faceClassName="min-h-[42px] flex-row items-center gap-[8px] py-[8px] pl-[16px] pr-[12px]"
        >
          <ThemedText
            type="label"
            numberOfLines={1}
            className="shrink font-gabarito-bold"
          >
            {program.name}
          </ThemedText>
          <Icon name="chev" size={16} color={Colors[scheme].content} />
        </Ledge>
      </Animated.View>
      <View className="gap-[8px]">
        <Animated.View entering={arrive ? riseIn(at.title) : undefined}>
          <LayoutAnimationConfig skipEntering>
            <Animated.View
              key={title}
              entering={FadeIn.duration(Motion.duration.fast)}
            >
              <ThemedText type="todayTitle" accessibilityRole="header">
                {title}
              </ThemedText>
            </Animated.View>
          </LayoutAnimationConfig>
        </Animated.View>
        <Animated.View entering={arrive ? riseIn(at.intent) : undefined}>
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {stage.intent}
          </ThemedText>
        </Animated.View>
      </View>
      <Animated.View entering={arrive ? riseIn(at.tiles) : undefined}>
        <StageTiles
          tiles={position.tiles}
          variant="today"
          justDone={justDone}
          justDelay={justDelay}
          pulse={pulse}
          pulseDelay={pulseDelay}
          onPressDone={onDoneTile}
          label={(n, state) => tileLabel(copy.today.position, n, state)}
        />
      </Animated.View>
    </View>
  );
}
