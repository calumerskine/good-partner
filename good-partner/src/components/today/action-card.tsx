import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type AnimatedStyle,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useOnArrivalTouch } from "@/components/animation";
import { GroundShadow } from "@/components/stage/ground-shadow";
import { CardBack } from "@/components/table/card-back";
import { dealPose, type DealPose } from "@/components/table/deal-pose";
import type { Deal } from "@/components/table/use-deal";
import { ThemedText } from "@/components/themed-text";
import { flipTurn } from "@/components/today/flip-turn";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { Ledge } from "@/components/ui/ledge";
import { MetaRow } from "@/components/ui/meta-row";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import type { Intensity } from "@/types/domain";
import { Colors, Depth, Radii } from "@/theme";
import { cn } from "@/utils/cn";
import { resolveDimension } from "@/utils/theme/dimension-style";
import type { FamilyName } from "@/utils/theme/family";

export type ActionCardProps = {
  title: string;
  body: string;
  /** Why it works: the back's paragraph. */
  why: string;
  /** The back's sources line: the first citation whole, and "+2" for the rest (drawn bold); absent with no sources. */
  sources?: { line: string; more: string | undefined };
  dimensionId: string | null;
  dimensionName: string;
  /** The meta line: minutes and moment, then the intensity bars. */
  meta: string;
  intensity: Intensity;
  intensityLabel: string;
  /** Active: the "You're on it" badge, and the reminder's time when one is set. */
  active?: { badge: string; reminder: string | null } | null;
  flipped: boolean;
  onFlip(): void;
  /** `backHead`: the back's first line, "Why this works · Presence". */
  hints: { front: string; back: string; backHead: string };
  a11y: { front: string; back: string };
  /** The deal from the corner piece. */
  deal?: Deal;
  /** The beat's lift on Did it, from `beatPose`. */
  beatStyle?: AnimatedStyle<ViewStyle>;
};

/** The back's 14pt spine in the dimension's face. Complete literals, so Tailwind can read each. */
const SPINE: Partial<Record<FamilyName, string>> = {
  presence: "border-l-presence-face dark:border-l-presence-face-dark",
  expression: "border-l-expression-face dark:border-l-expression-face-dark",
  initiative: "border-l-initiative-face dark:border-l-initiative-face-dark",
  resilience: "border-l-resilience-face dark:border-l-resilience-face-dark",
  curiosity: "border-l-curiosity-face dark:border-l-curiosity-face-dark",
  reliability: "border-l-reliability-face dark:border-l-reliability-face-dark",
};
const SPINE_NEUTRAL = "border-l-navy-track dark:border-l-navy-track-dark";

/** The face has a 2pt outline; what is drawn inside it rounds 2 less. */
const INNER_RADIUS = Radii.sheet - 2;
/** The accent quarter figure in the front's top right corner (`.afig.plain`). */
const FIGURE = { size: 104, right: -38, top: -54 } as const;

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
 * The day's action as a card (`actionCardR1`, ported from master's `dealt-card.tsx`). A `Ledge` at card depth with two
 * faces on one navy slab, so the flip reads as one object:
 *
 * - **Front**: navy, the accent quarter figure in the corner (never a dimension's colour: no dimension on the front),
 *   the Active badge and reminder, the title, the description, then the meta line and the flip hint.
 * - **Back**: the card ground with the dimension's spine and token, "Why this works · {dimension}", the reason, the
 *   sources line and the back hint.
 *
 * Both faces stay mounted so the card keeps the taller one's height; the hidden one is out of the touch path and the
 * screen reader. Motion: the card notices a touch (tilts toward it, once); `deal-in` from the corner piece
 * (`dealPose` on the deal's clock); `card-flip` on `spring.card`, the faces swapping at 90° (Reduce Motion: a
 * cross-fade); and the beat's lift on Did it (`beatStyle`).
 */
export function ActionCard({
  title,
  body,
  why,
  sources,
  dimensionId,
  dimensionName,
  meta,
  intensity,
  intensityLabel,
  active,
  flipped,
  onFlip,
  hints,
  a11y,
  deal,
  beatStyle,
}: ActionCardProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduced = useReduceMotion();
  const { family, known } = resolveDimension(dimensionId);
  const [heights, setHeights] = useState<Record<Side, number>>({
    front: 0,
    back: 0,
  });
  const [size, setSize] = useState({ w: 0, h: 0 });

  // ── card-flip ──
  const turn = Motion.flip.style === "turn" && !reduced;
  const side = useSharedValue(flipped ? 1 : 0);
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
  // Turned only while it turns: at rest the face being read is drawn flat, so its text stays crisp (`flipTurn`).
  const flipStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: Motion.flip.perspective },
      { rotateY: `${flipTurn(side.get(), turn).card}deg` },
    ],
  }));
  const frontStyle = useAnimatedStyle(() => ({
    opacity: turn ? (side.get() < 0.5 ? 1 : 0) : 1 - clamp01(side.get()),
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: turn ? (side.get() >= 0.5 ? 1 : 0) : clamp01(side.get()),
    transform: [
      { perspective: Motion.flip.perspective },
      { rotateY: `${flipTurn(side.get(), turn).back}deg` },
    ],
  }));

  // ── deal-in ──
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

  // ── the card notices you ──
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
  const sideStyle = (hidden: boolean) =>
    hidden
      ? ({ position: "absolute", top: 0, left: 0, right: 0 } as const)
      : ({ flexGrow: 1 } as const);

  const navyInk = Colors[scheme].navyInk;
  const content = Colors[scheme].content;

  return (
    <Animated.View style={beatStyle}>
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
                  style={[sideStyle(showBack), frontStyle]}
                >
                  <Ledge
                    depth="card"
                    radius="sheet"
                    onNavy
                    onPress={onFlip}
                    accessibilityLabel={a11y.front}
                    className="grow"
                    faceClassName="border-navy-2 bg-navy dark:border-navy-track-dark dark:bg-navy-dark"
                    slabClassName="bg-navy-2 dark:bg-navy-2-dark"
                  >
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
                        className="bg-action-face dark:bg-action-face-dark"
                        style={{
                          position: "absolute",
                          width: FIGURE.size,
                          height: FIGURE.size,
                          right: FIGURE.right,
                          top: FIGURE.top,
                          borderRadius: FIGURE.size / 2,
                        }}
                      />
                    </View>
                    <View className="grow justify-between gap-[12px] px-[20px] pb-[20px] pt-[18px]">
                      <View className="gap-[12px]">
                        {active ? (
                          <View className="flex-row flex-wrap items-center gap-[10px] pr-[44px]">
                            <View className="flex-row items-center gap-[6px] rounded-full bg-action-face py-[4px] pl-[8px] pr-[12px] dark:bg-action-face-dark">
                              <Icon name="check" size={14} color={navyInk} />
                              <ThemedText
                                type="meta"
                                className="font-gabarito-bold text-navy-ink dark:text-navy-ink-dark"
                              >
                                {active.badge}
                              </ThemedText>
                            </View>
                            {active.reminder ? (
                              <View className="flex-row items-center gap-[5px]">
                                <Icon
                                  name="bell"
                                  size={14}
                                  color={Colors[scheme].navyMuted}
                                />
                                <ThemedText
                                  type="meta"
                                  className="text-navy-muted dark:text-navy-muted-dark"
                                >
                                  {active.reminder}
                                </ThemedText>
                              </View>
                            ) : null}
                          </View>
                        ) : null}
                        <ThemedText type="subhead" className="pr-[44px]">
                          {title}
                        </ThemedText>
                        <ThemedText
                          type="body"
                          className="text-navy-muted dark:text-navy-muted-dark"
                        >
                          {body}
                        </ThemedText>
                      </View>
                      <View className="flex-row items-end justify-between gap-[10px] pt-[6px]">
                        <View className="shrink">
                          <MetaRow
                            text={meta}
                            intensity={intensity}
                            intensityLabel={intensityLabel}
                          />
                        </View>
                        <View className="flex-row items-center gap-[6px]">
                          <Icon
                            name="flip"
                            size={16}
                            color={Colors[scheme].navyMuted}
                          />
                          <ThemedText
                            type="meta"
                            className="text-navy-muted dark:text-navy-muted-dark"
                          >
                            {hints.front}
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
                    accessibilityLabel={a11y.back}
                    className="grow"
                    faceClassName={cn(
                      "border-navy border-l-[14px] dark:border-navy-track-dark dark:bg-navy-2-dark",
                      known ? SPINE[family] : SPINE_NEUTRAL,
                    )}
                    slabClassName="bg-navy-2 dark:bg-navy-2-dark"
                  >
                    <View className="grow justify-between gap-[12px] px-[20px] pb-[20px] pt-[18px]">
                      <View className="flex-row items-center gap-[10px]">
                        <DimensionToken dimensionId={dimensionId} size={28} />
                        <ThemedText
                          type="meta"
                          className="shrink text-content-muted dark:text-content-muted-dark"
                        >
                          {hints.backHead}
                        </ThemedText>
                      </View>
                      <ThemedText className="font-gabarito-medium text-[15px] leading-[22px] text-content dark:text-content-dark">
                        {why}
                      </ThemedText>
                      {sources ? (
                        <View className="border-t-[2px] border-border pt-[10px] dark:border-border-dark">
                          <ThemedText
                            type="meta"
                            className="text-content-muted dark:text-content-muted-dark"
                          >
                            {sources.line}
                            {sources.more ? (
                              <ThemedText
                                type="meta"
                                className="font-gabarito-bold text-content-muted dark:text-content-muted-dark"
                              >
                                {` ${sources.more}`}
                              </ThemedText>
                            ) : null}
                          </ThemedText>
                        </View>
                      ) : null}
                      <View className="flex-row items-center gap-[6px] pt-[6px]">
                        <Icon name="flip" size={16} color={content} />
                        <ThemedText
                          type="meta"
                          className="shrink text-content dark:text-content-dark"
                        >
                          {hints.back}
                        </ThemedText>
                      </View>
                    </View>
                  </Ledge>
                </Animated.View>
              </Animated.View>
            </Animated.View>
            {deal?.playing ? (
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
    </Animated.View>
  );
}
