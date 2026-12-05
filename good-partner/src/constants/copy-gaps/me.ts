// Lines S4 Me needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Each line names its proposed CMS path. The three clock lines are S1's and S5's too (Rulings §0.1): same keys, same
// words, proposed once at `config.chrome`.
export const gaps = {
  /** profilePage.account.providerApple: `{provider}` in `signedInWith` when Apple hides the address. */
  providerApple: "Apple",
  /** profilePage.account.providerGoogle: `{provider}` in `signedInWith` for a Google account with no address. */
  providerGoogle: "Google",
  /** profilePage.identity.identityLine: the living situation and the time together, joined. */
  identityLine: "{living} · {together}",
  /** profilePage.kept.chartValueGainA11y: one dimension in the graph's spoken label, when it has grown. */
  chartValueGain: "{name} {score} out of 100, up {n}",
  /** config.chrome.clockEarlier: the clock stepper's minus, spoken. */
  clockEarlier: "Earlier",
  /** config.chrome.clockLater: the clock stepper's plus, spoken. */
  clockLater: "Later",
  /** config.chrome.clockField: the clock stepper's typed field, spoken. */
  clockField: "Time, on the 24-hour clock",
  /** config.chrome.clockDone: the bar over the number pad that commits a typed time (onboarding's `setup.typingDone`
   *  says the same word under its own key; the content pass joins them). */
  clockDone: "Done",
  /** profilePage.settings.saveFailed: the clock sheet's notice after a failed save. */
  saveFailed: "Couldn't save the time. Try again.",
  /** profilePage.identity.resendFailed: under the confirm row after a failed resend. */
  resendFailed: "Couldn't send the link. Try again.",
  /** profilePage.identity.signOutFailed: the sign-out sheet's notice after a failure. */
  signOutFailed: "Couldn't sign out. Try again.",
  /** profilePage.account.deleteFailed: the delete sheet's notice after a failure. */
  deleteFailed: "Couldn't delete your account. Try again.",
} as const;

/** The gaps as plain strings: what `meModel` and the parts read. */
export type MeGaps = { readonly [K in keyof typeof gaps]: string };
