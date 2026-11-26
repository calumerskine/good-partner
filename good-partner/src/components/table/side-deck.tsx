import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useOnArrivalTouch } from "@/components/animation";
import { throwPose } from "@/components/onboarding/step-transition";
import type { SideDeck as SideDeckModel } from "@/components/scenes/home/today-controller";
import { useClip } from "@/components/stage/use-clip";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { ExtraCard } from "@/components/ui/extra-card";
import { Icon } from "@/components/ui/icon";
import { InlineNotice } from "@/components/ui/inline-notice";
import { Ledge } from "@/components/ui/ledge";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Families } from "@/theme";
import { actionTags, type MomentKey } from "@/utils/action/action-tags";
import type { Action } from "@/utils/sanity/types/action";
import { CardBack } from "./card-back";
import { bezierAt, dealContact, dealPose, type DealFrom, type DealPose } from "./deal-pose";

const T = Motion.table;
const SHAPE = T.draw.shape;
const SPRINGS = { thud: Motion.spring.thud, wobble: Motion.spring.wobble };
const CURVES = { out: Motion.bezier.out, inOut: Motion.bezier.inOut, flight: Motion.bezier.dealFlight };
/** The drawn card lands (~450): the quiz's lead-in, wind-up and flight, no landing beat. */
const LANDS = T.draw.at + dealContact(SHAPE) + SHAPE.settle;
/** The draw's clip: the flight, then the buttons' `content-rise` from the landing. */
const DRAW_MS = LANDS + Motion.duration.base;

/** A card of the side deck's stack (spec §4): 52 × 72 dp. */
export const SIDE_CARD = { w: 52, h: 72 } as const;
/** Each card under the top one sits 3 dp left and down, as the program's deck does. */
const STEP = 3;
/** The stack's turn: the draw's wind-up starts from it (`dealPose`, 9°). */
const TURN = 9;
/** The stack's box: three fanned cards, turned. */
const BOX = { w: SIDE_CARD.w + STEP * 2 + 8, h: SIDE_CARD.h + STEP * 2 };

type Point = { x: number; y: number };

type SideDeckProps = {
  /** Cards still on the stack today (3, 2, 1). */
  remaining: number;
  /** "Draw an extra". */
  label: string;
  /** "Extras never count toward your days." */
  note: string;
  /** "Draw an extra card. Extras don't count toward your days." */
  accessibilityLabel: string;
  onPress: () => void;
  /** Today is busy (spec §6): the press does nothing. */
  disabled: boolean;
  /** A 2 dp view at the top card's centre: where a drawn card leaves from. */
  anchorRef?: Ref<View>;
};

/**
 * The side deck (spec §4, §6.5): a small stack of periwinkle card backs,
 * 52 × 72 dp, turned and fanned like the program's deck, with "Draw an extra"
 * and, muted, "Extras never count toward your days." A new piece, on a slab
 * because it presses (`ledge-press`, `press-sm`, `tap`) — not the decorative
 * `Deck`, which is pointer-inert at the screen's edge. The stack shows one card
 * fewer after each draw.
 */
export function SideDeck({
  remaining,
  label,
  note,
  accessibilityLabel,
  onPress,
  disabled,
  anchorRef,
}: SideDeckProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  // Bottom card first, so the top one draws over them.
  const cards = [2, 1, 0].filter((i) => i < Math.max(0, remaining));
  return (
    <Ledge
      family="neutral"
      tone="soft"
      depth="sm"
      radius="card"
      onPress={onPress}
      disabled={disabled}
      // Busy is a moment: the piece waits without dimming, like the Board piece.
      faded={false}
      haptic="tap"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      faceClassName="flex-row items-center gap-[16px] px-[16px] py-[8px]"
    >
      <View style={{ width: BOX.w, height: BOX.h }}>
        <View
          style={{
            position: "absolute",
            left: STEP * 2 + 4,
            top: 0,
            width: SIDE_CARD.w,
            height: SIDE_CARD.h,
            transform: [{ rotate: `${TURN}deg` }],
          }}
        >
          {cards.map((i) => (
            <View
              key={i}
              className="items-center justify-center rounded-[10px] border-[2px] border-action-soft-ledge bg-action-soft dark:border-action-soft-ledge-dark dark:bg-action-soft-dark"
              style={{
                position: "absolute",
                width: SIDE_CARD.w,
                height: SIDE_CARD.h,
                transform: [{ translateX: -STEP * i }, { translateY: STEP * i }],
              }}
            >
              <Icon name="pair" size={20} color={Families.action[scheme].face} />
            </View>
          ))}
          {/* The top card's centre, unmoved by its turn. */}
          <View
            ref={anchorRef}
            collapsable={false}
            pointerEvents="none"
            style={{
              position: "absolute",
              left: SIDE_CARD.w / 2 - 1,
              top: SIDE_CARD.h / 2 - 1,
              width: 2,
              height: 2,
            }}
          />
        </View>
      </View>
      <View className="flex-1 gap-[2px]">
        <ThemedText type="label">{label}</ThemedText>
        <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
          {note}
        </ThemedText>
      </View>
    </Ledge>
  );
}

export type SideDeckCopy = {
  extraLabel: string;
  extraNote: string;
  extraA11y: string;
  extraDone: string;
  extraPutBack: string;
  extraNotToday: string;
  extraEmpty: string;
  extraFailed: string;
  cardFlipHint: string;
  minutesUnit: string;
  momentLabels: Record<MomentKey, string>;
};

/** A card that has left the table: thrown back (put back) or faded (not today). */
type Leaving = { action: Action; kind: "throw" | "fade" };

const measureCentre = (node: View | null) =>
  new Promise<Point | null>((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) =>
      resolve(w > 0 && h > 0 ? { x: x + w / 2, y: y + h / 2 } : null),
    );
  });

/**
 * The done state's last block (spec §6.5): the side deck, the extra drawn from
 * it, or "That's the deck for today."
 *
 * - **Draw** (a press on the stack, `tap`): on finger-up the card is drawn from
 *   the stack into the block's place on the quiz's move (`table.draw.shape`,
 *   face up by 55% of the flight, no landing beat) as the stack fades
 *   (`dur-fast`); its buttons `content-rise` from the landing (~450).
 * - **Put it back** (1st and 2nd draw): the card is thrown (`table.throw`) and
 *   the stack returns with one card fewer.
 * - **Not today** (the last draw): the card fades and the deck is spent.
 * - **Did it**: the controller's write, never optimistic (`button-loading`);
 *   the card's spine turns mint (`ExtraCard`) and the buttons fade. A failure
 *   is an `inline-notice` (and `warn`, the controller's), the buttons stay.
 *
 * Re-opened, everything is at rest. A touch-down lands a draw in flight.
 * Reduce Motion: Fade, 100 ms — the card in place, or gone.
 */
export function SideDeckBlock({
  deck,
  copy,
  dimensionName,
}: {
  deck: SideDeckModel;
  copy: SideDeckCopy;
  dimensionName: (id: string | null | undefined) => string;
}) {
  const chrome = useChrome();
  const reduced = useReduceMotion();
  const anchor = useRef<View>(null);
  // The stack's centre at the press: where the card just drawn flies from.
  // Null for a card that is simply there (a re-open).
  const [drawnFrom, setDrawnFrom] = useState<Point | null>(null);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const [leaves, setLeaves] = useState(0);
  const drawClip = useClip({ duration: DRAW_MS });
  const leaveMs =
    leaving?.kind === "throw" ? T.throw.ms : reduced ? Motion.reduce.fade : Motion.duration.fast;
  const leaveClip = useClip({ duration: leaveMs, onEnd: () => setLeaving(null) });

  // A touch-down lands a move in the air (catalogue rule 6).
  useOnArrivalTouch(() => {
    if (drawClip.playing) drawClip.skip();
    if (leaveClip.playing) leaveClip.skip();
  });

  // Each leave: the clock back to 0 before its first frame is painted, then it plays.
  useLayoutEffect(() => {
    if (leaves > 0) leaveClip.t.set(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per leave
  }, [leaves]);
  useEffect(() => {
    if (leaves > 0) leaveClip.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per leave
  }, [leaves]);

  const inert = deck.inert || deck.saving;
  const tagsFor = (action: Action) =>
    actionTags(action, {
      minutesUnit: copy.minutesUnit,
      moments: copy.momentLabels,
      effort: chrome.effort,
    });

  const draw = () => {
    if (inert) return;
    void measureCentre(anchor.current).then((from) => {
      if (!deck.draw()) return;
      drawClip.reset();
      setDrawnFrom(from);
    });
  };
  const leave = (kind: Leaving["kind"]) => {
    const card = deck.card;
    if (!card) return;
    const left = kind === "throw" ? deck.putBack() : deck.notToday();
    if (!left) return;
    if (drawClip.playing) drawClip.skip();
    setDrawnFrom(null);
    setLeaving({ action: card.action, kind });
    setLeaves((n) => n + 1);
  };

  const card = deck.view === "card" ? deck.card : null;
  const stackFade = reduced ? Motion.reduce.fade : Motion.duration.fast;
  return (
    <View>
      {deck.view === "stack" ? (
        <Animated.View
          entering={
            leaving ? FadeIn.duration(stackFade).reduceMotion(ReduceMotion.Never) : undefined
          }
          exiting={FadeOut.duration(stackFade).reduceMotion(ReduceMotion.Never)}
        >
          <SideDeck
            remaining={deck.remaining}
            label={copy.extraLabel}
            note={copy.extraNote}
            accessibilityLabel={copy.extraA11y}
            onPress={draw}
            disabled={inert}
            anchorRef={anchor}
          />
        </Animated.View>
      ) : null}
      {card ? (
        <View key={card.id} className="gap-[12px]">
          <DrawFlight
            from={drawnFrom}
            t={drawClip.t}
            reduced={reduced}
            // Not measurable: the card and its buttons are simply there.
            onReady={(ok) => (ok ? drawClip.play() : drawClip.skip())}
          >
            <ExtraCard
              dimensionId={card.action.primaryDimensionTag ?? null}
              dimensionName={dimensionName(card.action.primaryDimensionTag)}
              title={card.action.title}
              body={card.action.description}
              tags={tagsFor(card.action)}
              done={card.done}
              doneLabel={copy.extraDone}
              onOpenWhy={deck.openWhy}
              disabled={inert}
              whyHint={copy.cardFlipHint}
            />
          </DrawFlight>
          {card.done ? null : (
            <Animated.View
              entering={
                drawnFrom !== null && reduced
                  ? FadeIn.duration(Motion.reduce.fade).reduceMotion(ReduceMotion.Never)
                  : undefined
              }
              exiting={FadeOut.duration(reduced ? Motion.reduce.fade : Motion.duration.base)
                .easing(Motion.easing.in)
                .reduceMotion(ReduceMotion.Never)}
              className="gap-[12px]"
            >
              <ClockRise t={drawClip.t} at={LANDS} on={drawnFrom !== null && !reduced}>
                <View className="gap-[8px]">
                  {deck.failed ? <InlineNotice message={copy.extraFailed} /> : null}
                  <Button
                    variant="filled"
                    intent="success"
                    // The extra pays nothing: a `tap`, never the commit's `press`.
                    haptic="tap"
                    disabled={deck.inert}
                    loading={deck.saving}
                    onPress={deck.done}
                  >
                    {copy.extraDone}
                  </Button>
                  <Button
                    variant="text"
                    intent="neutral"
                    disabled={inert}
                    onPress={() => leave(deck.last ? "fade" : "throw")}
                  >
                    {deck.last ? copy.extraNotToday : copy.extraPutBack}
                  </Button>
                </View>
              </ClockRise>
            </Animated.View>
          )}
        </View>
      ) : null}
      {deck.view === "empty" ? (
        <Animated.View
          entering={
            leaving ? FadeIn.duration(stackFade).reduceMotion(ReduceMotion.Never) : undefined
          }
          className="min-h-[44px] items-center justify-center"
        >
          <ThemedText
            type="caption"
            className="text-center text-content-muted dark:text-content-muted-dark"
          >
            {copy.extraEmpty}
          </ThemedText>
        </Animated.View>
      ) : null}
      {leaving ? (
        <LeavingCard key={leaves} t={leaveClip.t} kind={leaving.kind} reduced={reduced}>
          <ExtraCard
            dimensionId={leaving.action.primaryDimensionTag ?? null}
            dimensionName={dimensionName(leaving.action.primaryDimensionTag)}
            title={leaving.action.title}
            body={leaving.action.description}
            tags={tagsFor(leaving.action)}
            done={false}
            doneLabel={copy.extraDone}
            onOpenWhy={noop}
            disabled
            whyHint={copy.cardFlipHint}
          />
        </LeavingCard>
      ) : null}
    </View>
  );
}

const noop = () => {};

/** The card's pose this frame, with its opacity. */
type Pose = DealPose & { opacity: number };

const REST: Pose = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, lift: 0, opacity: 1 };

/**
 * The extra drawn from the stack into its place: the quiz's draw (`dealPose`
 * on `table.draw.shape`, from `table.draw.at`), from the stack's centre and
 * size to the card's, face down until 55% of the flight. Measured on its first
 * layout; hidden until then. `from` null: the card is simply there. Reduce
 * Motion: it fades in place over `reduce.fade`.
 */
function DrawFlight({
  from,
  t,
  reduced,
  onReady,
  children,
}: {
  from: Point | null;
  t: SharedValue<number>;
  reduced: boolean;
  /** Measured (true: play the clip) or not measurable (false: at rest). */
  onReady: (ok: boolean) => void;
  children: ReactNode;
}) {
  // Read once: only the card that mounts on the draw flies.
  const [start] = useState(from);
  const flying = start !== null && !reduced;
  const cardRef = useRef<View>(null);
  const delta = useSharedValue<DealFrom | null>(null);
  // The flight couldn't be measured: the card is at rest instead.
  const grounded = useSharedValue(false);
  const measured = useRef(false);

  const measure = () => {
    if (start === null || measured.current) return;
    measured.current = true;
    const node = cardRef.current;
    const ground = () => {
      grounded.set(true);
      onReady(false);
    };
    if (!node) {
      ground();
      return;
    }
    node.measureInWindow((x, y, w, h) => {
      if (w <= 0 || h <= 0) {
        ground();
        return;
      }
      delta.set({
        dx: start.x - (x + w / 2),
        dy: start.y - (y + h / 2),
        sx: SIDE_CARD.w / w,
        sy: SIDE_CARD.h / h,
      });
      onReady(true);
    });
  };

  const pose = useDerivedValue<Pose>(() => {
    if (!flying || grounded.get()) return REST;
    const f = delta.get();
    if (f === null) return { ...REST, opacity: 0 };
    const at = t.get() - T.draw.at;
    if (at <= 0) return { ...REST, opacity: 0 };
    return { ...dealPose(at, SHAPE, SPRINGS, CURVES, f), opacity: 1 };
  });
  const cardStyle = useAnimatedStyle(() => {
    const p = pose.get();
    return {
      opacity: p.opacity,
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
  // Face down for the first part of the flight: the stack's back shows.
  const faceStyle = useAnimatedStyle(() => ({ opacity: pose.get().ry > 90 ? 0 : 1 }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: pose.get().ry > 90 ? 1 : 0,
    transform: [{ perspective: Motion.deal.perspective }, { rotateY: "180deg" }],
  }));

  return (
    <Animated.View
      ref={cardRef}
      collapsable={false}
      onLayout={measure}
      entering={
        start !== null && reduced
          ? FadeIn.duration(Motion.reduce.fade).reduceMotion(ReduceMotion.Never)
          : undefined
      }
      style={cardStyle}
    >
      <Animated.View style={faceStyle}>{children}</Animated.View>
      {flying ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, backStyle]}>
          <CardBack />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/**
 * `content-rise` on the draw's clock: 12 dp low into place over
 * `duration.base` from `at` (the landing). `on` false: simply there.
 */
function ClockRise({
  t,
  at,
  on,
  children,
}: {
  t: SharedValue<number>;
  at: number;
  on: boolean;
  children: ReactNode;
}) {
  // Read once: buttons that were there stay there.
  const [rise] = useState(on);
  const style = useAnimatedStyle(() => {
    if (!rise) return { opacity: 1, transform: [{ translateY: 0 }] };
    const u = bezierAt(Motion.bezier.out, Math.min(1, Math.max(0, (t.get() - at) / Motion.duration.base)));
    return { opacity: u, transform: [{ translateY: (1 - u) * Motion.distance.rise }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * A card leaving the table, over the block in the place it held: thrown back
 * to the deck (`table.throw`, down and away) or faded (`dur-fast`). Reduce
 * Motion: either is a Fade, `reduce.fade`. Takes no touch and is unspoken.
 */
function LeavingCard({
  t,
  kind,
  reduced,
  children,
}: {
  t: SharedValue<number>;
  kind: Leaving["kind"];
  reduced: boolean;
  children: ReactNode;
}) {
  const fade = useSharedValue(1);
  const fadeOnly = reduced || kind === "fade";
  useEffect(() => {
    if (!fadeOnly) return;
    fade.set(
      withTiming(0, {
        duration: reduced ? Motion.reduce.fade : Motion.duration.fast,
        easing: Motion.easing.in,
      }),
    );
  }, [fadeOnly, reduced, fade]);
  const style = useAnimatedStyle(() => {
    if (fadeOnly) return { opacity: fade.get() };
    const p = throwPose(t.get(), T.throw, Motion.bezier.in);
    return {
      opacity: p.opacity,
      transform: [
        { perspective: T.throw.perspective },
        { translateX: p.x },
        { translateY: p.y },
        { rotateX: `${p.rx}deg` },
        { rotateZ: `${p.rz}deg` },
        { scaleX: p.sx },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: "absolute", left: 0, right: 0, top: 0 }, style]}
    >
      {children}
    </Animated.View>
  );
}
