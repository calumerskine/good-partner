import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import type { View } from "react-native";
import { useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useClip } from "@/components/stage/use-clip";
import type { DealKind } from "@/components/today/today-screen";
import { Motion } from "@/constants/motion";
import { dealContact, type DealFrom } from "./deal-pose";
import { DECK_CARD } from "./deck";

export type Deal = {
  /** The deal's clock, from the lead-in: the card's pose is `dealPose(t - lead)`. */
  t: SharedValue<number>;
  /** A deal is in flight: the card takes its pose from `t`, not its rest. */
  on: SharedValue<boolean>;
  /** Where the card starts relative to its slot, measured when the deal starts. */
  from: SharedValue<DealFrom>;
  /** The card's opacity: 0 until a deal or a fade brings it in. */
  appear: SharedValue<number>;
  /** The lead-in before the wind-up, on `t`'s clock. */
  lead: number;
  /** Contact, on `t`'s clock. */
  contact: number;
  /** The card's outer view (a ref callback) and the corner piece's centre, for the measure. */
  card: (node: View | null) => void;
  deckRef: RefObject<View | null>;
  /** The card is in the air (mount its shadow and its back). */
  playing: boolean;
  /** Call from the card's `onLayout`: a deal owed before layout starts now. */
  onCardLayout(): void;
  /** A touch-down finished the deal (`deal-in`: "any touch-down finishes it"). */
  skip(): void;
};

type Box = { x: number; y: number; w: number; h: number };

const measure = (ref: RefObject<View | null>) =>
  new Promise<Box | null>((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
  });

const D = Motion.deal;
/** A swap's replacement waits for the old card to go back to the corner (07 §4.4). */
const SWAP_LEAD = 220;

const leadOf = (kind: DealKind) => (kind === "swap" ? SWAP_LEAD : Motion.delay.deal);
const flies = (kind: DealKind) => kind === "arrive" || kind === "oneMore" || kind === "swap";

/**
 * Today's card, dealt from the corner piece (`deal-in` on one clip, 07 §4.4). `arrive`, `oneMore` and `swap` fly:
 * the card and the corner's centre are measured, and after the lead-in the card winds up face down at the corner,
 * flies to its slot turning face up by 60% of the flight and lands with `spring.thud`'s give, every transform a
 * function of `t`. `fade` is one `duration.fast` fade; `none` is the card at rest. One deal per mount: a new card is a
 * new mount (the body keys it on its slot and action).
 *
 * `onStart` runs once when the deal starts, whatever its kind (the device mark, `onArrived`); `onContact` at contact.
 * Reduce Motion: the card fades in over `reduce.fade` (the kind is `fade` by then; see `dealKindOf`).
 */
export function useDeal(kind: DealKind, o: { onStart?(): void; onContact?(): void } = {}): Deal {
  const on = useSharedValue(false);
  const from = useSharedValue<DealFrom>({ dx: 0, dy: 0, sx: 1, sy: 1 });
  const appear = useSharedValue(kind === "none" ? 1 : 0);
  const started = useRef(false);
  const cardRef = useRef<View>(null);
  const deckRef = useRef<View>(null);
  const lead = leadOf(kind);
  const contact = lead + dealContact(D);

  const clip = useClip({
    duration: contact + D.settle,
    cues: [{ at: contact, id: "contact" }],
    onCue: (id) => {
      if (id === "contact") o.onContact?.();
    },
    onEnd: () => {
      on.set(false);
      appear.set(1);
    },
  });

  const begin = () => o.onStart?.();

  // `fromLayout`: the card has been laid out, so a failed measure is final.
  const start = async (fromLayout: boolean) => {
    if (started.current) return;
    if (!flies(kind)) {
      started.current = true;
      begin();
      if (kind === "fade") appear.set(withTiming(1, { duration: Motion.duration.fast, easing: Motion.easing.out }));
      return;
    }
    started.current = true;
    if (clip.reduced) {
      begin();
      appear.set(withTiming(1, { duration: Motion.reduce.fade }));
      return;
    }
    const [card, deck] = await Promise.all([measure(cardRef), measure(deckRef)]);
    if (!card) {
      // Not laid out yet: the card's first layout tries again. After its layout, give up rather than hide it.
      if (fromLayout) {
        begin();
        appear.set(1);
      } else started.current = false;
      return;
    }
    begin();
    if (!deck) {
      appear.set(1);
      return;
    }
    from.set({
      dx: deck.x + deck.w / 2 - (card.x + card.w / 2),
      dy: deck.y + deck.h / 2 - (card.y + card.h / 2),
      sx: DECK_CARD.w / card.w,
      sy: DECK_CARD.h / card.h,
    });
    on.set(true);
    appear.set(1);
    clip.play();
  };

  const arrived = useEffectEvent(() => {
    start(false);
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => arrived());
    return () => cancelAnimationFrame(frame);
  }, []);

  return {
    t: clip.t,
    on,
    from,
    appear,
    lead,
    contact,
    card: (node) => {
      cardRef.current = node;
    },
    deckRef,
    playing: clip.playing,
    onCardLayout: () => {
      start(true);
    },
    skip: () => {
      if (on.get()) clip.skip();
    },
  };
}
