import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { FieldFocusRing } from "@/components/onboarding/inputs/field";
import { useStepMotion } from "@/components/onboarding/step-motion";
import { throwPose, turnPose } from "@/components/onboarding/step-transition";
import { GroundShadow } from "@/components/stage/ground-shadow";
import { OnNavyReset } from "@/components/ui/navy";
import { Motion } from "@/constants/motion";
import { Radii } from "@/theme";
import { cn } from "@/utils/cn";
import { CardBack } from "./card-back";
import { dealPose, type DealFrom, type DealPose } from "./deal-pose";
import { DECK_CARD } from "./deck";
import type { NoteFold } from "./seal-view";

/**
 * The note's paper (§4, `.lab-note` in `onboarding-lab.css`): text at
 * `font`/`line` from `padTop` inside the border, `pad` on the other sides,
 * and a `rule`-thick line every `line` from `lineTop`, so the words sit on
 * the lines. `minHeight` is the card's, `compactMinHeight` on a short screen
 * or at large type (§7).
 */
export const NOTE_PAPER = {
  padTop: 22,
  pad: 20,
  font: 19,
  line: 34,
  lineTop: 46,
  rule: 2,
  minHeight: 220,
  compactMinHeight: 140,
} as const;

/** The note at rest: leaning, whole, its words showing. */
const NOTE_REST: NoteFold = { scale: 1, opacity: 1, text: 1, rz: Motion.note.tilt };
/** The card's outline, on each side. */
const CARD_EDGE = 2;
/** One squared corner: the note's top left (`border-radius: 6px 20px 20px 20px`). */
const NOTE_CORNERS = "rounded-[20px] rounded-tl-[6px]";

const T = Motion.table;
const SPRINGS = { thud: Motion.spring.thud, wobble: Motion.spring.wobble };
const CURVES = { out: Motion.bezier.out, inOut: Motion.bezier.inOut, flight: Motion.bezier.dealFlight };
const TURN_EASE = { in: Motion.bezier.in, out: Motion.bezier.out, inOut: Motion.bezier.inOut };
const SHAPE = T.draw.shape;
const PEEK = T.turn.peek;
/** The draw's wind-up and flight: the part a card played back to the deck runs. */
const TO_DECK = SHAPE.wind + SHAPE.flight;

type Box = { x: number; y: number; w: number; h: number };

/** The card's pose this frame: a deal pose plus its opacity and perspective. */
type Pose = DealPose & { opacity: number; persp: number };

/**
 * The card's shadow (`.qslot .cshadow`): 0.16 at rest; in the air `dealClip`'s
 * `lerp(0.22, 0.09, air)`, held to 30% until the wind-up ends; on a throw it
 * stays on the table and fades over `SHADOW_FADE` (`discardClip`), shortened
 * with a shortened throw.
 */
const SHADOW = { rest: 0.16, dealRest: 0.22, dealPeak: 0.09, atDeck: 0.3 } as const;
const SHADOW_FADE = 300;

const REST: Pose = {
  x: 0, y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, lift: 0, opacity: 1,
  persp: T.throw.perspective,
};

const measure = (ref: RefObject<View | null>) =>
  new Promise<Box | null>((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
  });

/** A turn's move. Called from the pose and shadow worklets, so it is one too. */
function isTurn(m: string): m is "turn-out" | "turn-in" | "unturn-out" | "unturn-in" {
  "worklet";
  return m === "turn-out" || m === "turn-in" || m === "unturn-out" || m === "unturn-in";
}

/**
 * A quiz question as a card on the table (`.qslot .qface` in
 * `effects-table.css`): white, a 2px outline in the neutral slab colour, radius
 * 20, padding 20, the heading and the answers 20 apart. Flat and outlined with
 * no slab, because the card itself does not press — its answers do.
 *
 * On the onboarding table (`table-flow`) it moves itself on the wizard's clock:
 * thrown down and away when the next card comes (`discardClip`), drawn from
 * the deck when it is the next (`dealClip` on `QDEAL`, `table.draw.at` in),
 * and both played backwards for Back. `deckRef` is its own step's deck: where
 * it is drawn from and goes back to. Text never rotates on its own — the card
 * turns as one piece of paper.
 *
 * In a round (§4) it is one card of a hand: `peek` draws the round's next card
 * behind it, blank, at `table.turn.peek` inside the card's own transform (so a
 * draw deals the hand as one object), and `pips` marks which card of the hand
 * this is. Card 1 to card 2 is the turn (`turnPose`): card 1 slides away and
 * card 2, already on the table, comes forward from the peek; back, the
 * reverse. `throwMs` shortens the forward throw (a round's last card, §6.3);
 * back, it comes up on the shipped throw.
 *
 * `stock="note"` is the open-text question's paper (§4, §6.5): white, lined,
 * its top-left corner squared, leaning `Motion.note.tilt`. It still draws,
 * throws and unthrows like any card. Over its move it wears `fold`, the
 * note's own pose (`sealView`): the lean (straightened while its field has
 * focus), the seal's fold, and its lines and words fading. The lean is on the
 * whole card, never on the field alone, and is 0 while the field has focus.
 */
export function QuestionCard({
  children,
  deckRef,
  peek = false,
  pips,
  throwMs,
  stock = "card",
  focused = false,
  fold,
  still = false,
}: {
  children: ReactNode;
  deckRef?: RefObject<View | null>;
  /** The hand's next card peeks out behind this one. Hidden from assistive tech. */
  peek?: boolean;
  /** Which card of the hand this is: `n` of `of` bars filled (none for a hand of one). */
  pips?: { n: number; of: number };
  /** The forward throw's length, when shorter than the shipped one (the
   *  unthrow back is always the shipped throw). */
  throwMs?: number;
  /** The paper: a question card, or the note. */
  stock?: "card" | "note";
  /** The note's field has focus: the card's border wears `field-focus`. */
  focused?: boolean;
  /** The note's pose over its move. Absent: at rest, leaning. */
  fold?: SharedValue<NoteFold>;
  /** Sits out the wizard's move: the sealed note's card, folded away, while
   *  its envelope trades into the deck instead of being thrown (§6.6). */
  still?: boolean;
}) {
  const note = stock === "note";
  const restFold = useSharedValue(NOTE_REST);
  const paper = fold ?? restFold;
  const motion = useStepMotion();
  const zero = useSharedValue(0);
  const t: SharedValue<number> = motion?.t ?? zero;
  const move = motion && !still && !motion.reduced && motion.role !== "rest" ? motion.move : "rest";
  const fromDeck = move === "draw" || move === "undraw";
  // Shortened only for the forward throw (a round's end, §6.3); coming back
  // up from it (`unthrow`) keeps the shipped throw.
  const toss = throwMs !== undefined && move === "throw" ? { ...T.throw, ms: throwMs } : T.throw;
  const shadowFade = SHADOW_FADE * (toss.ms / T.throw.ms);
  // Turning, this card's peek is the other card itself (coming forward from
  // it, or going back to it): its own is not drawn until the move ends.
  const peekShown = peek && move !== "turn-out" && move !== "unturn-in";
  const cardRef = useRef<View>(null);
  // Where the deck's top card sits relative to this card, once measured.
  const from = useSharedValue<DealFrom | null>(null);

  const measureFromDeck = () => {
    if (!deckRef) return;
    void Promise.all([measure(cardRef), measure(deckRef)]).then(([card, deck]) => {
      if (!card || !deck) return;
      from.set({
        dx: deck.x + deck.w / 2 - (card.x + card.w / 2),
        dy: deck.y + deck.h / 2 - (card.y + card.h / 2),
        sx: DECK_CARD.w / card.w,
        sy: DECK_CARD.h / card.h,
      });
    });
  };

  // A card leaving for the deck was laid out long ago: measure as the move
  // starts. A card drawn from it is measured on its first layout too.
  useEffect(() => {
    if (fromDeck) measureFromDeck();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [fromDeck]);

  const pose = useDerivedValue<Pose>(() => {
    const now = t.get();
    if (move === "throw" || move === "unthrow") {
      // Back plays the throw in reverse: the card comes up from where it went.
      const p = throwPose(move === "throw" ? now : toss.ms - now, toss, Motion.bezier.in);
      return { ...REST, x: p.x, y: p.y, rx: p.rx, rz: p.rz, sx: p.sx, opacity: p.opacity, persp: T.throw.perspective };
    }
    if (isTurn(move)) {
      const p = turnPose(move, now, T.turn, TURN_EASE);
      return { ...REST, x: p.x, y: p.y, rz: p.rz, opacity: p.opacity };
    }
    if (fromDeck) {
      const f = from.get();
      // Not measured yet: a drawn card waits hidden, a card going back stays put.
      if (f === null) return { ...REST, opacity: move === "draw" ? 0 : 1 };
      const at = move === "draw" ? now - T.draw.at : TO_DECK - now;
      if (at <= 0) return { ...REST, opacity: 0 };
      const p = dealPose(at, SHAPE, SPRINGS, CURVES, f);
      return { ...p, opacity: 1, persp: Motion.deal.perspective };
    }
    return REST;
  });

  const cardStyle = useAnimatedStyle(() => {
    const p = pose.get();
    return {
      opacity: p.opacity,
      transform: [
        { perspective: p.persp },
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
  // Face down for the first part of a draw (and the last of a card going
  // back): the deck's back shows, turned so it reads the right way round.
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const lift = useDerivedValue(() => pose.get().lift);
  // Follows the card across the table, not its turns.
  const shadowStyle = useAnimatedStyle(() => {
    const p = pose.get();
    const now = t.get();
    let opacity = SHADOW.rest / SHADOW.dealRest;
    if (move === "throw" || move === "unthrow") {
      const k = move === "throw" ? now : toss.ms - now;
      opacity *= 1 - Math.min(1, Math.max(0, k / shadowFade));
      return { opacity, transform: [{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }] };
    }
    if (isTurn(move)) opacity *= p.opacity;
    if (fromDeck) {
      const at = move === "draw" ? now - T.draw.at : TO_DECK - now;
      opacity = p.opacity === 0 || at <= 0 ? 0 : at < SHAPE.wind - 10 ? SHADOW.atDeck : 1;
    }
    return {
      opacity,
      transform: [
        { translateX: p.x },
        { translateY: p.y },
        { scaleX: p.sx },
        { scaleY: p.sy },
      ],
    };
  });
  const faceStyle = useAnimatedStyle(() => ({ opacity: pose.get().ry > 90 ? 0 : 1 }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: pose.get().ry > 90 ? 1 : 0,
    transform: [{ perspective: Motion.deal.perspective }, { rotateY: "180deg" }],
  }));
  // The next card, blank, where it lies under this one (§4): offset and turned.
  const peekStyle = useAnimatedStyle(() => ({
    opacity: pose.get().ry > 90 ? 0 : 1,
    transform: [{ translateX: PEEK.x }, { translateY: PEEK.y }, { rotateZ: `${PEEK.rz}deg` }],
  }));

  // The note's own pose, around everything the card moves (its shadow too):
  // the paper turns and folds as one piece.
  const paperStyle = useAnimatedStyle(() => {
    const f = note ? paper.get() : NOTE_REST;
    return {
      opacity: note ? f.opacity : 1,
      transform: [{ rotateZ: `${note ? f.rz : 0}deg` }, { scale: note ? f.scale : 1 }],
    };
  });
  // Its lines and its words fade together as it folds.
  const wordsStyle = useAnimatedStyle(() => ({ opacity: note ? paper.get().text : 1 }));

  const showPips = pips !== undefined && pips.of > 1;
  // Every line that fits inside the border.
  const inner = size ? size.h - 2 * CARD_EDGE : 0;
  const lines =
    note && inner > NOTE_PAPER.lineTop + NOTE_PAPER.rule
      ? Math.floor((inner - NOTE_PAPER.lineTop - NOTE_PAPER.rule) / NOTE_PAPER.line) + 1
      : 0;

  return (
    <Animated.View style={paperStyle}>
      {size ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shadowStyle]}>
          <GroundShadow
            lift={lift}
            width={size.w}
            height={size.h}
            radius={Radii.sheet}
            rest={SHADOW.dealRest}
            peak={SHADOW.dealPeak}
          />
        </Animated.View>
      ) : null}
    <Animated.View
      ref={cardRef}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (size?.w !== width || size?.h !== height) setSize({ w: width, h: height });
        if (move === "draw" && from.get() === null) measureFromDeck();
      }}
      style={cardStyle}
    >
      {peekShown ? (
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute inset-0 rounded-[20px] border-[2px] border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark"
          style={peekStyle}
        />
      ) : null}
      <Animated.View
        style={faceStyle}
        className={cn(
          "border-[2px] border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark",
          note
            ? cn("overflow-hidden px-[20px] pb-[20px] pt-[22px]", NOTE_CORNERS)
            : "gap-[20px] rounded-[20px] p-[20px]",
        )}
      >
        {lines > 0 ? (
          // The rules the words sit on (`.lab-note`'s repeating gradient).
          // One `line`-tall row per rule, the rule its bottom edge: the first
          // starts at `lineTop + rule - line` (14), so rule k is at
          // `lineTop + k·line` (`NOTE_PAPER`).
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute inset-x-0 top-[14px]"
            style={wordsStyle}
          >
            {Array.from({ length: lines }, (_, i) => (
              <View
                key={i}
                className="h-[34px] border-b-[2px] border-border dark:border-border-dark"
              />
            ))}
          </Animated.View>
        ) : null}
        {showPips ? (
          // Which card of the hand: no "1 of 2" text, the peek and the pips say it.
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute inset-x-0 top-[7px] flex-row justify-center gap-[4px]"
          >
            {Array.from({ length: pips.of }, (_, i) => (
              <View
                key={i}
                className={cn(
                  "h-[6px] w-[14px] rounded-full",
                  i < pips.n
                    ? "bg-action-face dark:bg-action-face-dark"
                    : "bg-track dark:bg-track-dark",
                )}
              />
            ))}
          </View>
        ) : null}
        {note ? (
          <Animated.View style={wordsStyle}>
            <OnNavyReset>{children}</OnNavyReset>
          </Animated.View>
        ) : (
          <OnNavyReset>{children}</OnNavyReset>
        )}
      </Animated.View>
      {note ? <FieldFocusRing focused={focused} error={false} className={NOTE_CORNERS} /> : null}
      {fromDeck ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, backStyle]}>
          <CardBack />
        </Animated.View>
      ) : null}
    </Animated.View>
    </Animated.View>
  );
}
