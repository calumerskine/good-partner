import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import type { TileState } from "@/utils/program/tile-state";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";

type TileProps = {
  /** The day number the tile shows. */
  day: number;
  state: TileState;
  /** `track`: 56 high, the week track. `board`: 44 high, the whole program. */
  size?: "track" | "board";
  /** Only a kept tile (`kept`, `just`) takes a press. Give it or leave it out
   *  and keep that choice for the life of the tile: a Ledge remounts its
   *  children when it gains or loses `onPress`. */
  onPress?: () => void;
  /** Spoken for the tile: "Day 3, kept". Passed in, never composed here. */
  accessibilityLabel?: string;
  /** `today` only: a new day's tile, which sends one ring out as it appears
   *  (`today-ring-pulse`). Read on mount. */
  pulse?: boolean;
};

/** The ring round today's tile: 3px of gap, then 3px of ring. */
const RING = 3;
const GAP = 3;
const SLAB = 4;

/**
 * One day (`tile`). Five states:
 *
 * - `kept`, `just`: a mint piece on a 4px slab carrying a check. It presses
 *   only when given `onPress`; without one it is a flat static piece.
 * - `today`: a lavender piece with the day number, **static** (no slab) inside
 *   a steady ring. The ring is a bordered wrapper, pulled out of the layout
 *   with negative margins so the tile keeps its cell, as the reference's
 *   `box-shadow` does.
 * - `next`: a flat socket, a dashed lavender outline.
 * - `future`: a flat track-coloured tile with the number.
 *
 * Every state sits its face 4px above the cell's bottom, so a row of mixed
 * states lines up whether or not a piece has a slab under it. On navy the flat
 * states read `navy-track`, and the ring turns white.
 */
export function Tile({ day, state, size = "track", onPress, accessibilityLabel, pulse = false }: TileProps) {
  const onNavy = useOnNavy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const height = size === "board" ? 44 : 56;
  const glyph = size === "board" ? 20 : 24;
  const faceClassName = cn(
    "items-center justify-center",
    size === "board" ? "h-[44px]" : "h-[56px]",
  );

  if (state === "kept" || state === "just") {
    const face = (
      <Ledge
        family="done"
        tone="solid"
        depth="sm"
        radius="tile"
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        // A static kept tile has no slab; the margin keeps its face level with
        // its neighbours'.
        className={onPress ? undefined : "mb-[4px]"}
        faceClassName={faceClassName}
      >
        <Icon name="check" size={glyph} color={Families.done[scheme].on} />
      </Ledge>
    );
    return onPress ? face : <Described label={accessibilityLabel}>{face}</Described>;
  }

  if (state === "today") {
    return (
      <Described label={accessibilityLabel}>
        <View
          // Out of the layout by the ring's reach: the gap and the ring on every
          // side, less the 4px the face stands above the cell's floor.
          style={{
            margin: -(RING + GAP),
            marginBottom: SLAB - (RING + GAP),
            padding: GAP,
            borderWidth: RING,
            borderRadius: 14 + GAP + RING,
          }}
          className={
            onNavy
              ? "border-navy-ink dark:border-navy-ink-dark"
              : "border-action-face dark:border-action-face-dark"
          }
        >
          {pulse ? <RingPulse onNavy={onNavy} /> : null}
          <Ledge
            family="action"
            tone="solid"
            radius="tile"
            faceClassName={faceClassName}
          >
            <ThemedText
              allowFontScaling={false}
              className={cn("text-[20px] leading-[24px] font-gabarito-black", FAMILY.action.onText)}
            >
              {day}
            </ThemedText>
          </Ledge>
        </View>
      </Described>
    );
  }

  if (state === "next") {
    return (
      <Described label={accessibilityLabel}>
        <View
          className={cn(
            "mb-[4px] items-center justify-center rounded-[14px] border-[2px] border-dashed",
            onNavy
              ? "border-navy-ink dark:border-navy-ink-dark"
              : "border-action-face dark:border-action-face-dark",
          )}
          style={{ height }}
        >
          <ThemedText
            allowFontScaling={false}
            className={cn(
              "text-[18px] leading-[22px] font-gabarito-extra-bold",
              onNavy ? "text-navy-ink dark:text-navy-ink-dark" : "text-accent dark:text-accent-dark",
            )}
          >
            {day}
          </ThemedText>
        </View>
      </Described>
    );
  }

  return (
    <Described label={accessibilityLabel}>
      <View
        className={cn(
          "mb-[4px] items-center justify-center rounded-[14px]",
          onNavy ? "bg-navy-track dark:bg-navy-track-dark" : "bg-track dark:bg-track-dark",
        )}
        style={{ height }}
      >
        <ThemedText
          allowFontScaling={false}
          className={cn(
            "text-[18px] leading-[22px] font-gabarito-extra-bold",
            onNavy
              ? "text-navy-muted dark:text-navy-muted-dark"
              : "text-content-muted dark:text-content-muted-dark",
          )}
        >
          {day}
        </ThemedText>
      </View>
    </Described>
  );
}

/** One accessibility element for a piece that is not itself a button. With no
 *  label it adds nothing and the children read as they are. */
/**
 * `today-ring-pulse`: "this one is today". `ringPulse.at` after the tile
 * appears, a second ring the shape of the steady one spreads to
 * `scale.ringPulse` and fades from `alpha.ringPulse` over `dur-slow`,
 * ease-out. Once: no bob, no repeat. A border View, no shadow. Reduce Motion:
 * Static — not drawn.
 */
function RingPulse({ onNavy }: { onNavy: boolean }) {
  const reduceMotion = useReduceMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    t.set(
      withDelay(
        Motion.ringPulse.at,
        withTiming(1, { duration: Motion.duration.slow, easing: Motion.easing.out }),
      ),
    );
  }, [reduceMotion, t]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      // Nothing before it starts: the steady ring is already there.
      opacity: p > 0 ? Motion.alpha.ringPulse * (1 - p) : 0,
      transform: [{ scale: 1 + (Motion.scale.ringPulse - 1) * p }],
    };
  });
  if (reduceMotion) return null;
  return (
    <Animated.View
      pointerEvents="none"
      className={
        onNavy
          ? "border-navy-ink dark:border-navy-ink-dark"
          : "border-action-face dark:border-action-face-dark"
      }
      // Over the steady ring exactly: an absolute child sits inside its
      // parent's border, so it reaches back out by the ring's width.
      style={[
        {
          position: "absolute",
          top: -RING,
          left: -RING,
          right: -RING,
          bottom: -RING,
          borderWidth: RING,
          borderRadius: 14 + GAP + RING,
        },
        style,
      ]}
    />
  );
}

function Described({ label, children }: { label?: string; children: React.ReactNode }) {
  if (label === undefined) return <>{children}</>;
  return (
    <View accessible accessibilityLabel={label}>
      {children}
    </View>
  );
}
