// When the ask before the first reminder is due (12 §4.6, §5.6). Pure; checked by ask-rules.check.mjs.

/** The sheet is offered at the first "I'm on it" and once more after a Not now, then never. */
export const MAX_ASKS = 2;

/** Due while the system has not been asked, the profile is loaded and fewer than two Not nows are counted. */
export function askDue({ status, asks, profileLoaded }: { status: "granted" | "denied" | "undetermined"; asks: number; profileLoaded: boolean }): boolean {
  return profileLoaded && status === "undetermined" && asks < MAX_ASKS;
}
