// The notification slice's switches and names (12 §7). Values only: the pure rules import it by relative path.

/** Android's one channel for all nine. The old app's id, so its channel is renamed rather than orphaned. */
export const CHANNEL_ID = "daily-reminder";
/** The evening notification's category: its two actions. A category id must not contain `:` or `-`. */
export const CATEGORY_EVENING = "evening";
/** The evening's Did it: opens the app and hands Today the `didIt` intent. */
export const ACTION_DID_IT = "didIt";
/** The evening's Not today: records the closed day without opening the app. */
export const ACTION_NOT_TODAY = "notToday";
/** Arch §12 row 7's fallback: true makes Not today open the app, in case a killed app never hears it. */
export const NOT_TODAY_OPENS_APP = false;
/** Arch §12 row 17's safe form for guideline 4.5.4: the four purchase reminders only with offers ticked. */
export const REMINDERS_NEED_OFFERS = false;
/** A delivered notification plays the system sound (silent while the app is in the foreground on iOS). */
export const PLAY_SOUND = true;
/** Passes closer together than this run once. */
export const SYNC_DEBOUNCE_MS = 300;
/** The device's list of what it set: `{ v: 1, userId, items }`. */
export const DEVICE_LIST_KEY = "gp.notifications.device";
/** A Not today heard by the listener and not yet written: `{ key, at }`. */
export const NOT_TODAY_KEY = "gp.notifications.notToday";
/** A tap waiting for the loop is dropped after this long, as the nav drops a held one (its `HOLD_MS`): the app never
 *  jumps somewhere long after the tap. A Not today is not dropped: its stored record carries it. */
export const TAP_MAX_AGE_MS = 10_000;
