import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { View } from "react-native";
import {
  useAnimatedReaction,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import type { StageController } from "@/components/stage/stage";
import { useClip } from "@/components/stage/use-clip";
import { Motion } from "@/constants/motion";
import type { CompleteDay } from "@/hooks/use-complete-day";
import { haptics } from "@/utils/haptics";
import type { CompletionRow } from "@/utils/program/celebration-plan";
import { stampDip, stampTimes, type StampGeom } from "./stamp-pose";

export type StampPhase = "idle" | "pressed" | "returning";

export type Stamp = {
  /** The commit's clock: the card's pose is `stampPose(t)`. */
  t: SharedValue<number>;
  /** Where the toss goes, measured at the press. */
  geom: SharedValue<StampGeom>;
  /** The card's size at the press: the footprint it leaves is this big. */
  cardSize: SharedValue<{ w: number; h: number }>;
  /**
   * `pressed`: the card has been stamped and the write is out — it waits at
   * the gate, then is tossed and lands. `returning`: the write failed and the
   * card is lifting back to its slot. `idle` otherwise.
   */
  phase: StampPhase;
  /** Today holds on the open day while the card is on the table (no "done" yet). */
  holding: boolean;
  /** The row of the write whose card has landed: T0 of the celebration. */
  landed: CompletionRow | null;
  /** Bumps on every press: Today finishes its deal first. */
  presses: number;
  /** The card's outer view and today's tile, measured at the press. */
  card: RefObject<View | null>;
  tile: RefObject<View | null>;
  /** The press frame of Mark as done, once `complete.commit()` has started a write. */
  begin(): void;
  reduced: boolean;
};

const S = Motion.stamp;
const T = stampTimes(S);
const AT_REST: StampGeom = { dx: 0, dy: 0, sx: 1, sy: 1 };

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

/**
 * `mark-done-commit` (spec §9; `stampClip` in `effects-table.js`), never
 * optimistic. The press frame lifts the card (`press`, the button's own); it
 * slams into the table and turns mint, the clock holds `camera.hitStop`, the
 * table dips and `thud` fires. Then the clip **waits at its gate** for as long
 * as the write is pending — pressed and mint, the button's spinner after
 * `delay.spinner`. Only when the row arrives does the gate open: the card is
 * tossed onto today's tile and lands, and the landing is `landed` — T0 of
 * `celebrate-action`. A failed write: `warn` and the notice (Today's own), and
 * the card lifts back to its slot, the clip played backwards. The button is
 * usable throughout; a press after a failure stamps again.
 *
 * Until the card lands Today `holding`s the open day, so the cache patch that
 * comes with the row does not swap Today for "done" under the card in flight.
 *
 * Reduce Motion: Snap — nothing moves; the celebration's end state is the
 * landing, the moment the row arrives.
 */
export function useStamp({
  complete,
  stage,
}: {
  complete: CompleteDay;
  stage: StageController | null;
}): Stamp {
  const [phase, setPhase] = useState<StampPhase>("idle");
  const [landed, setLanded] = useState<CompletionRow | null>(null);
  const [presses, setPresses] = useState(0);
  // The row the write returned, held until its card lands.
  const [arrived, setArrived] = useState<CompletionRow | null>(null);
  const [seenRow, setSeenRow] = useState(complete.row);
  const [seenState, setSeenState] = useState(complete.state);
  const open = useSharedValue(false);
  const geom = useSharedValue<StampGeom>(AT_REST);
  const cardSize = useSharedValue({ w: 0, h: 0 });
  const card = useRef<View>(null);
  const tile = useRef<View>(null);

  const clip = useClip({
    duration: T.land,
    cues: [{ at: T.contact, id: "thud" }],
    freezes: [{ at: T.contact, ms: Motion.camera.hitStop }],
    gate: { at: T.wait, open },
    onCue: (id) => {
      if (id === "thud") haptics.thud();
    },
    onEnd: () => {
      setPhase("idle");
      setLanded(arrived);
      setArrived(null);
    },
  });
  const reduced = clip.reduced;

  // ── The write's answers, render-phase, once each. ──

  const row = complete.row;
  if (row !== seenRow) {
    setSeenRow(row);
    if (row) {
      // Stamped: the card waits at the gate for this. Not stamped (Reduce
      // Motion, or a write nobody pressed for): it lands now.
      if (phase === "pressed" && !reduced) setArrived(row);
      else {
        setPhase("idle");
        setLanded(row);
      }
    }
  }
  const state = complete.state;
  if (state !== seenState) {
    setSeenState(state);
    if (state === "failed" && phase === "pressed") setPhase(reduced ? "idle" : "returning");
  }

  // The gate opens on the row; a failure sets the card back.
  useEffect(() => {
    if (arrived && phase === "pressed") open.set(true);
  }, [arrived, phase, open]);
  const setBack = useEffectEvent(() => {
    clip.rewind(S.rewind.ms, S.rewind.after, () => setPhase("idle"));
  });
  useEffect(() => {
    if (phase === "returning") setBack();
  }, [phase]);

  // The whole table dips on contact, once (spec §9 rule 3).
  const dip = stage?.dip;
  useAnimatedReaction(
    () => clip.t.get(),
    (t) => {
      if (dip) dip.set(stampDip(t, S));
    },
  );
  useEffect(
    () => () => {
      dip?.set(0);
    },
    [dip],
  );

  const begin = () => {
    setPresses((n) => n + 1);
    setPhase("pressed");
    setArrived(null);
    open.set(false);
    if (reduced) return;
    geom.set(AT_REST);
    clip.play();
    void Promise.all([measure(card), measure(tile)]).then(([c, f]) => {
      if (c) cardSize.set({ w: c.w, h: c.h });
      if (!c || !f) return;
      geom.set({
        dx: f.x + f.w / 2 - (c.x + c.w / 2),
        dy: f.y + f.h / 2 - (c.y + c.h / 2),
        sx: f.w / c.w,
        sy: f.h / c.h,
      });
    });
  };

  return {
    t: clip.t,
    geom,
    cardSize,
    phase,
    holding: phase === "pressed",
    landed,
    presses,
    card,
    tile,
    begin,
    reduced,
  };
}
