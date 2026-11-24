import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Radii } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY, type FamilyName } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { DimensionToken } from "./dimension-token";
import { Icon } from "./icon";
import { Ledge } from "./ledge";

type DealtCardProps = {
  /** The action's dimension. `null` or unknown → the neutral token and a
   *  `navy-track` disc and spine. */
  dimensionId: string | null;
  dimensionName: string;
  title: string;
  body: string;
  /** The reason it works: set large on the back. */
  why: string;
  minutes?: number;
  /** Said after the minutes: "min". Without it the duration is left out. */
  minutesUnit?: string;
  flipped: boolean;
  onFlip: () => void;
  /** The front's flip hint, "Why this works". Also heads the back. */
  hintFront: string;
  /** The back's flip hint, "Back to the action". */
  hintBack: string;
};

/** The back's 14px spine, in the dimension's face. Complete literals, one per
 *  family, because Tailwind only emits a class it can read in full. */
const SPINE: Partial<Record<FamilyName, string>> = {
  presence: "border-l-presence-face dark:border-l-presence-face-dark",
  expression: "border-l-expression-face dark:border-l-expression-face-dark",
  initiative: "border-l-initiative-face dark:border-l-initiative-face-dark",
  resilience: "border-l-resilience-face dark:border-l-resilience-face-dark",
  curiosity: "border-l-curiosity-face dark:border-l-curiosity-face-dark",
  reliability: "border-l-reliability-face dark:border-l-reliability-face-dark",
};
const SPINE_NEUTRAL = "border-l-navy-track dark:border-l-navy-track-dark";

/** The card's face has a 2px outline; what is drawn inside it rounds 2 less. */
const INNER_RADIUS = Radii.sheet - 2;

type Side = "front" | "back";

/**
 * The day's action, dealt as a card (`dealtCardV2`). A `Ledge` at `card` depth
 * and `sheet` radius, two faces that share one navy slab so the flip reads as
 * one object:
 *
 * - **Front**: navy, the dimension's token and name, the title and body, then
 *   the flip hint and the duration. The dimension's colour is a disc that
 *   breaks the top-right corner.
 * - **Back**: white (in dark, the lifted `navy-2`) with a 14px spine in the
 *   dimension's colour, a navy frame (`navy-track` in dark), the reason at 22
 *   ExtraBold.
 *
 * The flip here is a plain swap; the turn is a later task. Both faces stay
 * mounted so the card keeps the taller one's height and the page below does
 * not jump; the hidden one is out of the accessibility tree and the touch
 * path. `onFlip` is always set on both, so a Ledge never gains or loses its
 * press.
 */
export function DealtCard({
  dimensionId,
  dimensionName,
  title,
  body,
  why,
  minutes,
  minutesUnit,
  flipped,
  onFlip,
  hintFront,
  hintBack,
}: DealtCardProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const { family, known } = resolveDimension(dimensionId);
  const [heights, setHeights] = useState<Record<Side, number>>({ front: 0, back: 0 });

  const measure = (side: Side) => (e: LayoutChangeEvent) => {
    const height = e.nativeEvent.layout.height;
    setHeights((prev) => (prev[side] === height ? prev : { ...prev, [side]: height }));
  };
  const sideStyle = (hidden: boolean) =>
    hidden
      ? ({ position: "absolute", top: 0, left: 0, right: 0, opacity: 0 } as const)
      : ({ flexGrow: 1 } as const);

  const navyInk = Colors[scheme].navyInk;
  const accent = Colors[scheme].accent;
  const showDuration = minutes !== undefined && minutesUnit !== undefined;

  return (
    <View style={{ minHeight: Math.max(heights.front, heights.back) }}>
      <View
        onLayout={measure("front")}
        pointerEvents={flipped ? "none" : "auto"}
        accessibilityElementsHidden={flipped}
        importantForAccessibility={flipped ? "no-hide-descendants" : "auto"}
        style={sideStyle(flipped)}
      >
        <Ledge
          depth="card"
          radius="sheet"
          onNavy
          onPress={onFlip}
          className="grow"
          faceClassName="border-navy-2 bg-navy dark:border-navy-track-dark dark:bg-navy-dark"
          slabClassName="bg-navy-2 dark:bg-navy-2-dark"
        >
          {/* The disc is cut by the card's corner, so it lives in a clip of its
              own: the token and its 2px rim stay clear of any overflow. */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: INNER_RADIUS,
              overflow: "hidden",
            }}
          >
            <View
              className={known ? FAMILY[family].faceBg : "bg-navy-track dark:bg-navy-track-dark"}
              style={{
                position: "absolute",
                width: 104,
                height: 104,
                right: -38,
                top: -54,
                borderRadius: 52,
              }}
            />
          </View>
          {/* Three groups, `justify-between`: both faces share the taller one's
              height, and the slack falls in two even gaps (head | text | foot)
              rather than one hole above the footer. */}
          <View className="grow justify-between gap-[12px] px-[20px] pb-[20px] pt-[18px]">
            <View className="flex-row items-center gap-[10px]">
              <DimensionToken dimensionId={dimensionId} size={36} />
              {dimensionName === "" ? null : (
                <ThemedText type="label">{dimensionName}</ThemedText>
              )}
            </View>
            <View className="gap-[12px]">
              <ThemedText type="heading">{title}</ThemedText>
              <ThemedText type="body" className="text-navy-muted dark:text-navy-muted-dark">
                {body}
              </ThemedText>
            </View>
            <View className="flex-row items-center justify-between gap-[12px] pt-[6px]">
              <View className="shrink flex-row items-center gap-[6px]">
                <Icon name="flip" size={18} color={navyInk} />
                <ThemedText type="label" className="shrink">
                  {hintFront}
                </ThemedText>
              </View>
              {showDuration ? (
                <View className="flex-row items-center gap-[4px]">
                  <Icon name="clock" size={16} color={Colors[scheme].navyMuted} />
                  <ThemedText
                    type="caption"
                    className="text-navy-muted dark:text-navy-muted-dark"
                  >
                    {`${minutes} ${minutesUnit}`}
                  </ThemedText>
                </View>
              ) : null}
            </View>
          </View>
        </Ledge>
      </View>

      <View
        onLayout={measure("back")}
        pointerEvents={flipped ? "auto" : "none"}
        accessibilityElementsHidden={!flipped}
        importantForAccessibility={flipped ? "auto" : "no-hide-descendants"}
        style={sideStyle(!flipped)}
      >
        <Ledge
          depth="card"
          radius="sheet"
          onPress={onFlip}
          className="grow"
          faceClassName={cn(
            // In dark the paper side is lifted to `navy-2` so it steps away from
            // the navy front; the spine carries the dimension.
            "border-navy border-l-[14px] dark:border-navy-track-dark dark:bg-navy-2-dark",
            known ? SPINE[family] : SPINE_NEUTRAL,
          )}
          slabClassName="bg-navy-2 dark:bg-navy-2-dark"
        >
          <View className="grow justify-between gap-[12px] px-[20px] pb-[20px] pt-[18px]">
            <View className="flex-row items-center gap-[10px]">
              <DimensionToken dimensionId={dimensionId} size={28} />
              <ThemedText
                type="label"
                className="shrink text-content-muted dark:text-content-muted-dark"
              >
                {hintFront}
              </ThemedText>
            </View>
            <View className="gap-[12px]">
              <ThemedText className="text-[22px] leading-[28px] font-gabarito-extra-bold tracking-[-0.3px]">
                {why}
              </ThemedText>
              <ThemedText
                type="caption"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {dimensionName === "" ? title : `${dimensionName} · ${title}`}
              </ThemedText>
            </View>
            <View className="flex-row items-center gap-[6px] pt-[6px]">
              <Icon name="flip" size={18} color={accent} />
              <ThemedText type="label" className="shrink text-accent dark:text-accent-dark">
                {hintBack}
              </ThemedText>
            </View>
          </View>
        </Ledge>
      </View>
    </View>
  );
}
