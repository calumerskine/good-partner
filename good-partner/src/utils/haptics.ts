import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import { Motion } from "@/constants/motion";
import { allowHaptic } from "@/utils/haptic-gap";

/**
 * Every haptic in the app goes through here, so the platform guard and the
 * failure swallow live in one place.
 *
 * The calls reject on web and on hardware without a taptic engine, and an
 * unhandled rejection over a celebration screen would be a crash in exchange
 * for a buzz — so every one is caught and dropped. A missing haptic is not an
 * error condition.
 *
 * Two separate haptics inside 80 ms (`gap-haptic-min`) blur into one buzz, so
 * the second is dropped. `tick` is the exception: a ladder step is the point
 * of a sequence, so it bypasses the gap.
 *
 * Not gated on reduce-motion: a haptic is not motion, and for a user who has
 * turned animation off it is the only feedback left.
 */
const supported = Platform.OS === "ios" || Platform.OS === "android";

/** Ladder for `tick(step)`; Android flattens it. */
const LADDER = [
  Haptics.ImpactFeedbackStyle.Soft,
  Haptics.ImpactFeedbackStyle.Light,
  Haptics.ImpactFeedbackStyle.Light,
  Haptics.ImpactFeedbackStyle.Medium,
  Haptics.ImpactFeedbackStyle.Medium,
] as const;

let lastAt = 0;

const fire = (run: () => Promise<void>, force = false) => {
  if (!supported) return;
  const now = Date.now();
  if (!allowHaptic(now, lastAt, force)) return;
  lastAt = now;
  run().catch(() => {});
};

export const haptics = {
  /** A non-commit button, icon button, tile or card. */
  tap: () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** A submit that failed validation, or a write that failed after a press. */
  warn: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    ),
  /** The commit's slam only. */
  thud: () =>
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
  /** One turn of a `kept-flip` ladder. Bypasses the gap: steps are 90 ms
   *  apart inside a sequence, and the ladder is the point. */
  tick: (step: 0 | 1 | 2 | 3 | 4) =>
    fire(() => Haptics.impactAsync(LADDER[step]), true),
  /** One Heavy impact. A clip fires it twice, 140 ms apart, for the finale. */
  heavy: () =>
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  /** Committing an action — the one press that changes the record. */
  press: () =>
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** A mark landing: the day's tick, or the last tick of a finished week. */
  success: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** Picking a reflection. */
  select: () => fire(() => Haptics.selectionAsync()),
  /** Finishing the whole program. Twice, spaced, so it reads as bigger than
   *  every other tier rather than merely different. Returns a cancel for the
   *  second heavy: a screen that leaves inside the gap must not buzz after. */
  triumph: (): (() => void) => {
    haptics.heavy();
    const second = setTimeout(() => haptics.heavy(), Motion.delay.triumph);
    return () => clearTimeout(second);
  },
};
