import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Every haptic in the app goes through here, so the platform guard and the
 * failure swallow live in one place.
 *
 * The calls reject on web and on hardware without a taptic engine, and an
 * unhandled rejection over a celebration screen would be a crash in exchange
 * for a buzz — so every one is caught and dropped. A missing haptic is not an
 * error condition.
 *
 * Not gated on reduce-motion: a haptic is not motion, and for a user who has
 * turned animation off it is the only feedback left.
 */
const supported = Platform.OS === "ios" || Platform.OS === "android";

const fire = (run: () => Promise<void>) => {
  if (!supported) return;
  run().catch(() => {});
};

export const haptics = {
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
   *  every other tier rather than merely different. */
  triumph: () => {
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
    setTimeout(
      () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
      140,
    );
  },
};
