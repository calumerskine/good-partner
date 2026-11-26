import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useOnArrivalTouch } from "@/components/animation";
import { GroundShadow } from "@/components/stage/ground-shadow";
import { CardBack } from "@/components/table/card-back";
import { dealPose, type DealPose } from "@/components/table/deal-pose";
import type { Deal } from "@/components/table/use-deal";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors, Depth, Radii } from "@/theme";
import type { ActionTagsData } from "@/utils/action/action-tags";
import { cn } from "@/utils/cn";
import { FAMILY, type FamilyName } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { ActionTags } from "./action-tags";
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
  /** The back's one caption line under the why ("From Gottman (1999) +2"),
   *  composed by `sourcesLine`. Absent when the action has no sources: the back
   *  then carries no line at all. */
  sources?: string;
  /** Set when the day was swapped for where the player lives (spec §6.2):
   *  printed on the back above the sources line, never on the front. */
  swapNote?: string;
  /** When and how hard (`actionTags`): printed under the body, and appended to
   *  the card's spoken label. Without it the card carries no tag line. */
  tags?: ActionTagsData;
  flipped: boolean;
  onFlip: () => void;
  /** The front's flip hint, "Why this works". Also heads the back. */
  hintFront: string;
  /** The back's flip hint, "Back to the action". */
  hintBack: string;
  /** Today's deal (`useDeal`): the card is drawn from the deck when it plays. */
  deal?: Deal;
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

const REST: DealPose = {
  x: 0,
  y: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  sx: 1,
  sy: 1,
  lift: 0,
};
const DEAL_SPRINGS = { thud: Motion.spring.thud, wobble: Motion.spring.wobble };
const DEAL_CURVES = {
  out: Motion.bezier.out,
  inOut: Motion.bezier.inOut,
  flight: Motion.bezier.dealFlight,
};

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

type Side = "front" | "back";

/**
 * The day's action, dealt as a card (`dealtCardV2`). A `Ledge` at `card` depth
 * and `sheet` radius, two faces that share one navy slab so the flip reads as
 * one object:
 *
 * - **Front**: navy, the dimension's token and name, the title and body, the
 *   tag line (minutes, moment, effort), then the flip hint. The dimension's
 *   colour is a disc that breaks the top-right corner.
 * - **Back**: white (in dark, the lifted `navy-2`) with a 14px spine in the
 *   dimension's colour, a navy frame (`navy-track` in dark), the reason, then
 *   one caption line of sources when the action has any.
 *
 * Both faces stay mounted so the card keeps the taller one's height and the
 * page below does not jump; the hidden one is out of the accessibility tree
 * and the touch path. `onFlip` is always set on both, so a Ledge never gains
 * or loses its press.
 *
 * Motion, outermost first:
 *
 * - **The card notices you** (`bindNotice`): a touch tilts it toward the
 *   finger, once, and it springs back on release. Never on idle. The `tap` is
 *   the Ledge's own, on the press frame.
 * - **`deal-in`** (with `deal`): every transform a function of the deal's
 *   clock (`dealPose`). The card starts as the deck's top card, back up, and
 *   is face up by 60% of its flight; its shadow separates as it rises.
 * - **`card-flip`**: the turn about Y on `spring.card`, from wherever it is
 *   (a tap mid-flip reverses), the faces and the touch path swapping at 90°.
 *   `Motion.flip.style` `fade` (the spike's fallback) and Reduce Motion are a
 *   cross-fade with no rotation.
 */
export function DealtCard({
  dimensionId,
  dimensionName,
  title,
  body,
  why,
  sources,
  swapNote,
  tags,
  flipped,
  onFlip,
  hintFront,
  hintBack,
  deal,
}: DealtCardProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduced = useReduceMotion();
  const { family, known } = resolveDimension(dimensionId);
  const [heights, setHeights] = useState<Record<Side, number>>({
    front: 0,
    back: 0,
  });
  const [size, setSize] = useState({ w: 0, h: 0 });

  // ── card-flip ──────────────────────────────────────────────────────────
  // 0 = front, 1 = back. `turn` rotates through it; `fade` cross-fades.
  const turn = Motion.flip.style === "turn" && !reduced;
  const side = useSharedValue(flipped ? 1 : 0);
  // Which face takes touches and the screen reader: swapped at 90°.
  const [showBack, setShowBack] = useState(flipped);
  useEffect(() => {
    const to = flipped ? 1 : 0;
    if (turn) side.set(withSpring(to, Motion.spring.card));
    else
      side.set(
        withTiming(to, {
          duration: reduced ? Motion.reduce.fade : Motion.duration.fast,
        }),
      );
  }, [flipped, turn, reduced, side]);
  useAnimatedReaction(
    () => side.get() >= 0.5,
    (back, before) => {
      if (before !== null && back !== before) scheduleOnRN(setShowBack, back);
    },
  );
  const flipStyle = useAnimatedStyle(() =>
    turn
      ? {
          transform: [
            { perspective: Motion.flip.perspective },
            { rotateY: `${side.get() * 180}deg` },
          ],
        }
      : {
          transform: [
            { perspective: Motion.flip.perspective },
            { rotateY: "0deg" },
          ],
        },
  );
  const frontStyle = useAnimatedStyle(() => ({
    opacity: turn ? (side.get() < 0.5 ? 1 : 0) : 1 - clamp01(side.get()),
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: turn ? (side.get() >= 0.5 ? 1 : 0) : clamp01(side.get()),
    // Pre-turned, so it reads the right way round once the card has turned.
    transform: [
      { perspective: Motion.flip.perspective },
      { rotateY: turn ? "180deg" : "0deg" },
    ],
  }));

  // ── deal-in ────────────────────────────────────────────────────────────
  const zero = useSharedValue(0);
  const off = useSharedValue(false);
  const shown = useSharedValue(1);
  const still = useSharedValue({ dx: 0, dy: 0, sx: 1, sy: 1 });
  const t = deal?.t ?? zero;
  const on = deal?.on ?? off;
  const appear = deal?.appear ?? shown;
  const from = deal?.from ?? still;
  const lead = deal?.lead ?? 0;
  const contact = deal?.contact ?? 0;
  const pose = useDerivedValue<DealPose>(() =>
    on.get()
      ? dealPose(
          t.get() - lead,
          Motion.deal,
          DEAL_SPRINGS,
          DEAL_CURVES,
          from.get(),
        )
      : REST,
  );
  const dealStyle = useAnimatedStyle(() => {
    const p = pose.get();
    return {
      opacity: appear.get(),
      transform: [
        { perspective: Motion.deal.perspective },
        { translateX: p.x },
        { translateY: p.y },
        { rotateX: `${p.rx}deg` },
        { rotateY: `${p.ry}deg` },
        { rotateZ: `${p.rz}deg` },
        { scaleX: p.sx },
        { scaleY: p.sy },
      ],
    };
  });
  // Face up until the deal turns it past 90°; the deck's back shows then.
  const faceUpStyle = useAnimatedStyle(() => ({
    opacity: pose.get().ry > 90 ? 0 : 1,
  }));
  const cardBackStyle = useAnimatedStyle(() => ({
    opacity: pose.get().ry > 90 ? 1 : 0,
    transform: [
      { perspective: Motion.deal.perspective },
      { rotateY: "180deg" },
    ],
  }));
  // The shadow follows the card across the table (not its turns) and only
  // lives for the deal: faint at the deck, out by the end of the settle.
  const lift = useDerivedValue(() => pose.get().lift);
  const shadowStyle = useAnimatedStyle(() => {
    const p = pose.get();
    const now = t.get();
    const envelope =
      now < lead + Motion.deal.wind
        ? 0.3
        : now > contact
          ? 1 - clamp01((now - contact) / Motion.deal.settle)
          : 1;
    return {
      opacity: on.get() ? envelope : 0,
      transform: [
        { translateX: p.x },
        { translateY: p.y },
        { scaleX: p.sx },
        { scaleY: p.sy },
      ],
    };
  });
  // Any touch-down on Today finishes the deal.
  useOnArrivalTouch(() => deal?.skip());

  // ── the card notices you ───────────────────────────────────────────────
  const aimX = useSharedValue(0);
  const aimY = useSharedValue(0);
  const lean = useSharedValue(0);
  const box = useRef<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );
  const outer = useRef<View>(null);
  const aim = (px: number, py: number) => {
    const b = box.current;
    if (!b || b.w === 0 || b.h === 0) return;
    const timing = {
      duration: Motion.duration.press,
      easing: Motion.easing.out,
    };
    aimX.set(withTiming(clamp01((px - b.x) / b.w) * 2 - 1, timing));
    aimY.set(withTiming(clamp01((py - b.y) / b.h) * 2 - 1, timing));
    lean.set(withTiming(1, timing));
  };
  const onTouchStart = (e: GestureResponderEvent) => {
    if (reduced) return;
    const { pageX, pageY } = e.nativeEvent;
    outer.current?.measureInWindow((x, y, w, h) => {
      box.current = { x, y, w, h };
      aim(pageX, pageY);
    });
  };
  const onTouchMove = (e: GestureResponderEvent) => {
    if (box.current) aim(e.nativeEvent.pageX, e.nativeEvent.pageY);
  };
  const release = () => {
    if (!box.current) return;
    box.current = null;
    aimX.set(withSpring(0, Motion.spring.bounce));
    aimY.set(withSpring(0, Motion.spring.bounce));
    lean.set(withSpring(0, Motion.spring.bounce));
  };
  const noticeStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: Motion.notice.perspective },
      { rotateX: `${-aimY.get() * Motion.notice.rx}deg` },
      { rotateY: `${aimX.get() * Motion.notice.ry}deg` },
      { scale: 1 - (1 - Motion.notice.scale) * lean.get() },
    ],
  }));

  const measure = (which: Side) => (e: LayoutChangeEvent) => {
    const height = e.nativeEvent.layout.height;
    setHeights((prev) =>
      prev[which] === height ? prev : { ...prev, [which]: height },
    );
  };
  const onOuterLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) =>
      prev.w === width && prev.h === height ? prev : { w: width, h: height },
    );
    deal?.onCardLayout();
  };
  // The face shown is in the flow; the other lies over it at its own height,
  // so both are measured and the card keeps the taller one's.
  const sideStyle = (hidden: boolean) =>
    hidden
      ? ({ position: "absolute", top: 0, left: 0, right: 0 } as const)
      : ({ flexGrow: 1 } as const);

  const navyInk = Colors[scheme].navyInk;
  const accent = Colors[scheme].accent;
  const frontLabel = tags
    ? `${[dimensionName, title, body].filter((part) => part !== "").join(". ")}${tags.a11y}. ${hintFront}`
    : undefined;

  return (
    <View
      ref={(node) => {
        outer.current = node;
        deal?.card(node);
      }}
      onLayout={onOuterLayout}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={release}
      onTouchCancel={release}
      style={{ minHeight: Math.max(heights.front, heights.back) }}
    >
      {deal?.playing && size.w > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, shadowStyle]}
        >
          <GroundShadow
            lift={lift}
            width={size.w}
            height={size.h - Depth.card}
            radius={Radii.sheet}
            rest={0.22}
            peak={0.09}
          />
        </Animated.View>
      ) : null}
      <Animated.View style={[{ flexGrow: 1 }, noticeStyle]}>
        <Animated.View style={[{ flexGrow: 1 }, dealStyle]}>
          <Animated.View style={[{ flexGrow: 1 }, faceUpStyle]}>
            <Animated.View style={[{ flexGrow: 1 }, flipStyle]}>
              <Animated.View
                onLayout={measure("front")}
                pointerEvents={showBack ? "none" : "auto"}
                accessibilityElementsHidden={showBack}
                importantForAccessibility={
                  showBack ? "no-hide-descendants" : "auto"
                }
                // No `backfaceVisibility`: the faces swap by opacity at 90°.
                // Android judges "facing away" from a view's own rotation only,
                // so the pre-turned back always counted as away and never drew.
                style={[sideStyle(showBack), frontStyle]}
              >
                <Ledge
                  depth="card"
                  radius="sheet"
                  onNavy
                  onPress={onFlip}
                  accessibilityLabel={frontLabel}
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
                      className={
                        known
                          ? FAMILY[family].faceBg
                          : "bg-navy-track dark:bg-navy-track-dark"
                      }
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
                      <ThemedText
                        type="body"
                        className="text-navy-muted dark:text-navy-muted-dark"
                      >
                        {body}
                      </ThemedText>
                      {tags ? <ActionTags tags={tags} tone="navy" /> : null}
                    </View>
                    <View className="flex-row items-center gap-[12px] pt-[6px]">
                      <View className="shrink flex-row items-center gap-[6px]">
                        <Icon name="flip" size={18} color={navyInk} />
                        <ThemedText type="label" className="shrink">
                          {hintFront}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </Ledge>
              </Animated.View>

              <Animated.View
                onLayout={measure("back")}
                pointerEvents={showBack ? "auto" : "none"}
                accessibilityElementsHidden={!showBack}
                importantForAccessibility={
                  showBack ? "auto" : "no-hide-descendants"
                }
                style={[sideStyle(!showBack), backStyle]}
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
                      {/* Body, not the reference's 22px `whyline`: that is set
                          for a one-line why, and the authored ones are a
                          paragraph (~250 characters), which at 22px ran the
                          back — and so both faces — far past the front. */}
                      <ThemedText type="body">{why}</ThemedText>
                      {swapNote ? (
                        <ThemedText
                          type="caption"
                          className="text-content-muted dark:text-content-muted-dark"
                        >
                          {swapNote}
                        </ThemedText>
                      ) : null}
                      {sources ? (
                        <ThemedText
                          type="caption"
                          numberOfLines={1}
                          className="text-content-muted dark:text-content-muted-dark"
                        >
                          {sources}
                        </ThemedText>
                      ) : null}
                      <ThemedText
                        type="caption"
                        className="text-content-muted dark:text-content-muted-dark"
                      >
                        {dimensionName === ""
                          ? title
                          : `${dimensionName} · ${title}`}
                      </ThemedText>
                    </View>
                    <View className="flex-row items-center gap-[6px] pt-[6px]">
                      <Icon name="flip" size={18} color={accent} />
                      <ThemedText
                        type="label"
                        className="shrink text-accent dark:text-accent-dark"
                      >
                        {hintBack}
                      </ThemedText>
                    </View>
                  </View>
                </Ledge>
              </Animated.View>
            </Animated.View>
          </Animated.View>
          {deal?.playing ? (
            // The deck's card back, on the far side of the card while it is dealt.
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: Depth.card,
                },
                cardBackStyle,
              ]}
            >
              <CardBack />
            </Animated.View>
          ) : null}
        </Animated.View>
      </Animated.View>
    </View>
  );
}
