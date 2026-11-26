/**
 * What the note step draws of the seal (§6.5, §6.8): the seal's pose
 * (`sealPose` at the clip's `t`) put together with the writing state by `mix`.
 *
 * - `mix` 1: the seal as it plays. The card turns from the note's lean to 0
 *   as it folds (`pose.card.rz` runs from `tilt` to 0), so a card already
 *   straightened by focus folds without a jump.
 * - `mix` 0: the writing state, whatever the clock says: the card at rest at
 *   `lean`, the heading in place, no envelope, no title.
 * - Between: a cross-fade with no travel (Reduce Motion's 100 ms seal, and
 *   back from the sealed state's 150, both with the clock at its end). The
 *   card and the heading come in at rest, the envelope and the title go.
 *
 * Worklet-safe (the step's animated styles call it every frame) and covered
 * by `seal-view.check.mjs`. Imports types only.
 */
import type { EnvelopePose } from "./note-pose.ts";

/** The note card's pose on top of its own move: scale, opacity, its lines and words, its turn. */
export type NoteFold = { scale: number; opacity: number; text: number; rz: number };

type SealAt = {
  card: { scale: number; opacity: number; text: number; rz: number };
  heading: { opacity: number; x: number };
  envelope: EnvelopePose;
};

export type SealView = {
  card: NoteFold;
  heading: { opacity: number; x: number };
  envelope: EnvelopePose;
  /** How much of the sealed heading ("Sealed") shows: its own rise is separate. */
  title: number;
};

export function sealView(mix: number, pose: SealAt, lean: number, tilt: number): SealView {
  "worklet";
  const m = mix < 0 ? 0 : mix > 1 ? 1 : mix;
  if (m >= 1) {
    return {
      card: {
        scale: pose.card.scale,
        opacity: pose.card.opacity,
        text: pose.card.text,
        // `tilt` is the note's resting lean, never 0.
        rz: lean * (pose.card.rz / tilt) + 0,
      },
      heading: pose.heading,
      envelope: pose.envelope,
      title: 1,
    };
  }
  return {
    card: { scale: 1, opacity: 1 - m * (1 - pose.card.opacity), text: 1, rz: lean + 0 },
    heading: { opacity: 1 - m * (1 - pose.heading.opacity), x: 0 },
    envelope: { ...pose.envelope, opacity: pose.envelope.opacity * m + 0 },
    title: m,
  };
}
