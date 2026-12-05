// Lines S5 Notifications needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Each line names its proposed CMS path. The three clock lines are S1's and S4's too (Rulings §0.1): same keys, same
// words, proposed once at `config.chrome`.
export const gaps = {
  /** today.notifications.channelName: Android's name for the app's one notification channel, in the system's settings. */
  channelName: "Reminders",
  /** config.chrome.clockEarlier: the clock stepper's minus, spoken. */
  clockEarlier: "Earlier",
  /** config.chrome.clockLater: the clock stepper's plus, spoken. */
  clockLater: "Later",
  /** config.chrome.clockField: the clock stepper's typed field, spoken. */
  clockField: "Time, on the 24-hour clock",
} as const;
