import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { objectType, ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import type { TileState } from "@/utils/loop/types";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { PartsMotion } from "./motion";
import { tileLook, type TileLook } from "./stage-tile-look";

export type StageTilesProps = {
  /** The stage's five actions, numbered in the program (stage 2 reads 6 to 10). */
  tiles: { n: number; state: TileState }[];
  /** `today`: every tile a piece, a size up, as the owner drew Today. `program`: later tiles are flat. */
  variant: "today" | "program";
  /** The row at 0.55: a stage not yet open. */
  locked?: boolean;
  /** The tile that has just been done: it lands, once per value. */
  justDone?: number | null;
  /** 0: ms the just-done tile holds its current look (ring and all) before it lands. */
  justDelay?: number;
  /** A done tile presses when given (it opens that action's sheet). */
  onPressDone?: (n: number) => void;
  /** Each tile's spoken label. The current tile's carries "today's" from copy. */
  label: (n: number, state: TileState) => string;
};

/** The current tile's ring: 3 of gap in the canvas colour, then 3 of lavender. */
const GAP = 3;
const RING = 3;
const RADIUS = { card: 16, tile: 14 } as const;
const LOCKED_OPACITY = 0.55;

/**
 * One stage's five tiles, the same part on Today and on the program screen
 * (FB 7). The number on a tile is the action's number in the program.
 *
 * `justDone`: the newest done tile keeps its current look for `justDelay`,
 * then turns mint and pops from `scale.popFrom` on `spring.pop`, and its check
 * drops in 140 ms later. An object landing, on S1's beat. Reduce Motion: it is
 * simply done.
 */
export function StageTiles({
  tiles,
  variant,
  locked = false,
  justDone = null,
  justDelay = 0,
  onPressDone,
  label,
}: StageTilesProps) {
  return (
    <View
      className="flex-row items-end gap-[10px]"
      style={locked ? { opacity: LOCKED_OPACITY } : undefined}
      needsOffscreenAlphaCompositing={locked}
    >
      {tiles.map((t) => (
        <View key={t.n} className="flex-1">
          <Tile
            n={t.n}
            state={t.state}
            variant={variant}
            just={justDone === t.n && t.state === "done"}
            justDelay={justDelay}
            onPressDone={onPressDone}
            label={label(t.n, t.state)}
          />
        </View>
      ))}
    </View>
  );
}

function Tile({
  n,
  state,
  variant,
  just,
  justDelay,
  onPressDone,
  label,
}: {
  n: number;
  state: TileState;
  variant: "today" | "program";
  just: boolean;
  justDelay: number;
  onPressDone?: (n: number) => void;
  label: string;
}) {
  const reduceMotion = useReduceMotion();
  const landing = just && !reduceMotion;
  // Whether this tile has landed: once it has, the same `justDone` never plays again here. Until then a tile
  // that is `just` holds its current look, whether it was just at mount or became just later.
  const [landed, setLanded] = useState(false);
  // Full size while it holds its current look; the pop starts from `popFrom` at the beat.
  const scale = useSharedValue(1);
  const tick = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!landing || landed) return;
    timer.current = setTimeout(() => setLanded(true), justDelay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [landing, landed, justDelay]);

  // The beat: before the first frame of the done look, so it never shows at full size first.
  useLayoutEffect(() => {
    if (!landing || !landed) return;
    scale.set(Motion.scale.popFrom);
    scale.set(withSpring(1, Motion.spring.pop));
    tick.set(0);
    tick.set(withDelay(PartsMotion.tile.tickAt, withSpring(1, Motion.spring.pop)));
    // Once per landing: `landing` turning false later must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landed]);

  // Gone: the pop and the check stop with it.
  useEffect(
    () => () => {
      cancelAnimation(scale);
      cancelAnimation(tick);
    },
    [scale, tick],
  );

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  // Holding: the tile still reads as today's until its beat.
  const shown: TileState = landing && !landed ? "current" : state;
  const pressable = shown === "done" && onPressDone !== undefined;
  const look = tileLook(variant, shown, pressable);

  return (
    <Animated.View style={popStyle}>
      <TileBody
        look={look}
        n={n}
        label={label}
        onPress={pressable && onPressDone ? () => onPressDone(n) : undefined}
        tick={tick}
      />
    </Animated.View>
  );
}

function TileBody({
  look,
  n,
  label,
  onPress,
  tick,
}: {
  look: TileLook;
  n: number;
  label: string;
  onPress?: () => void;
  tick: SharedValue<number>;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const tickStyle = useAnimatedStyle(() => ({ transform: [{ scale: tick.get() }] }));
  const face = cn("items-center justify-center", look.face === 54 ? "h-[54px]" : "h-[56px]");

  const glyph =
    look.glyph === "check" ? (
      <Animated.View style={tickStyle}>
        <Icon name="check" size={24} color={Families.done[scheme].on} />
      </Animated.View>
    ) : (
      <ThemedText
        allowFontScaling={false}
        className={cn(
          objectType[look.glyph],
          look.family === "action" ? FAMILY.action.onText : "text-content-muted dark:text-content-muted-dark",
        )}
      >
        {n}
      </ThemedText>
    );

  if (look.kind === "flat") {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        className={cn(face, "rounded-[14px] bg-track dark:bg-track-dark")}
        style={{ marginBottom: look.lift }}
      >
        {glyph}
      </View>
    );
  }

  const piece = (
    <Ledge
      family={look.family ?? "neutral"}
      tone={look.tone ?? "solid"}
      depth={look.depth ?? "sm"}
      radius={look.radius}
      onPress={onPress}
      inert={look.kind === "inert"}
      haptic="tap"
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? label : undefined}
      faceClassName={cn(
        face,
        // Today's later tile: the subtle face on the card-ledge slab (`.wt.lg .tile-piece.later`).
        look.family === "neutral" && "bg-canvas-subtle dark:bg-canvas-subtle-dark",
      )}
    >
      {glyph}
    </Ledge>
  );

  if (onPress) return piece;

  const r = RADIUS[look.radius];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ marginBottom: look.lift }}>
      {look.ring ? (
        <View
          // Out of the layout by the ring's reach, so the tile keeps its cell, as the lab's box-shadow does.
          className="border-action-face bg-canvas dark:border-action-face-dark dark:bg-canvas-dark"
          style={{
            margin: -(GAP + RING),
            padding: GAP,
            borderWidth: RING,
            borderRadius: r + GAP + RING,
          }}
        >
          {piece}
        </View>
      ) : (
        piece
      )}
    </View>
  );
}
