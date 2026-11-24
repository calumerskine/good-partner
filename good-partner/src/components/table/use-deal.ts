import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { View } from "react-native";
import { useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useClip } from "@/components/stage/use-clip";
import { Motion } from "@/constants/motion";
import { dealContact, type DealFrom } from "./deal-pose";
import { DECK_CARD } from "./deck";

/** How Today arrives for its day (`useDayArrival`, with the first run told apart). */
export type DealArrival = "deal" | "fade" | "first-run" | "none";

export type Deal = {
  /** The deal's clock, from the lead-in: the card's pose is `dealPose(t - lead)`. */
  t: SharedValue<number>;
  /** A deal is in flight: the card takes its pose from `t`, not its rest. */
  on: SharedValue<boolean>;
  /** Where the card starts relative to its slot, measured when the deal starts. */
  from: SharedValue<DealFrom>;
  /** The card's opacity: 0 until a deal or a fade brings it in. */
  appear: SharedValue<number>;
  /** The lead-in before the wind-up (`delay.deal`), on `t`'s clock. */
  lead: number;
  /** Contact, on `t`'s clock: the week track's hop starts here. */
  contact: number;
  /** The card's outer view (a ref callback) and the deck's centre, for the measure. */
  card: (node: View | null) => void;
  deckRef: RefObject<View | null>;
  /** The deck's count has ticked down for the card dealt from it. */
  ticked: boolean;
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

const LEAD = Motion.delay.deal;
const D = Motion.deal;

/**
 * The day's card, dealt: `deal-in` on one clip. When Today arrives with
 * `deal` the card is hidden, the deck's top card and the card's slot are
 * measured, and the clip plays — a `delay.deal` lead-in (the moment
 * `useDayArrival` writes `lastDealtDay`), the wind-up, the flight, contact and
 * the settle, every transform a function of `t`. `fade` is one
 * `duration.fast` fade; `none` and `first-run` are nothing (the bridge dealt
 * day 1). No haptic: opening the app is not a touch.
 *
 * Reduce Motion: Fade — the card fades in at rest over `reduce.fade` and the
 * deck's count ticks at once.
 *
 * `ready` holds the arrival back (the card stays hidden) until the card's place
 * has stopped moving: the bridge is dealt only once the table has panned to it.
 */
export function useDeal(arrival: DealArrival, ready = true): Deal {
  const on = useSharedValue(false);
  const from = useSharedValue<DealFrom>({ dx: 0, dy: 0, sx: 1, sy: 1 });
  const appear = useSharedValue(arrival === "deal" || arrival === "fade" ? 0 : 1);
  const [ticked, setTicked] = useState(false);
  const started = useRef(false);
  const cardRef = useRef<View>(null);
  const deckRef = useRef<View>(null);

  const contact = LEAD + dealContact(D);
  const clip = useClip({
    duration: contact + D.settle,
    cues: [{ at: LEAD + D.wind + D.deck.countAt, id: "count" }],
    // A skip (and Reduce Motion) still ticks the count down.
    peaks: ["count"],
    onCue: (id) => {
      if (id === "count") setTicked(true);
    },
    onEnd: () => {
      on.set(false);
      appear.set(1);
      setTicked(true);
    },
  });

  /** Show the card at rest and owe nothing: the deal could not be staged. */
  const settle = () => {
    appear.set(1);
    setTicked(true);
  };

  // `fromLayout`: the card has been laid out, so a failed measure is final.
  const start = async (fromLayout: boolean) => {
    if (started.current || !ready) return;
    if (arrival === "fade") {
      started.current = true;
      appear.set(withTiming(1, { duration: Motion.duration.fast, easing: Motion.easing.out }));
      return;
    }
    if (arrival !== "deal") return;
    started.current = true;
    if (clip.reduced) {
      appear.set(withTiming(1, { duration: Motion.reduce.fade }));
      clip.play();
      return;
    }
    const [card, deck] = await Promise.all([measure(cardRef), measure(deckRef)]);
    if (!card) {
      // Not laid out yet: the card's first layout tries again. After its
      // layout, give up rather than leave the card hidden.
      if (fromLayout) settle();
      else started.current = false;
      return;
    }
    if (!deck) {
      // No deck to draw from (the last day): the card is simply there.
      settle();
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

  // A deal decided after the card mounted (the splash was still up) starts on
  // the next frame, once the card has its layout to measure.
  const arrived = useEffectEvent(() => {
    start(false);
  });
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => arrived());
    return () => cancelAnimationFrame(frame);
  }, [arrival, ready]);

  return {
    t: clip.t,
    on,
    from,
    appear,
    lead: LEAD,
    contact,
    card: (node) => {
      cardRef.current = node;
    },
    deckRef,
    ticked,
    playing: clip.playing,
    onCardLayout: () => {
      start(true);
    },
    skip: () => {
      if (on.get()) clip.skip();
    },
  };
}
