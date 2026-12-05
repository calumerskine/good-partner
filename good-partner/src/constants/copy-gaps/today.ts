// Lines S1 Today needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// `tileDone`, `tileCurrent`, `tileLater` are shared with copy-gaps/program.ts, and `clockEarlier`, `clockLater`,
// `clockField` with me.ts and notifications.ts (Rulings §0.1): the same keys and the same words in each.
export const gaps = {
  /** The program pill's hint. */
  pillHint: "Opens your program",
  tileDone: "Action {n} of {total}, done",
  tileCurrent: "Action {n} of {total}, today's",
  tileLater: "Action {n} of {total}",
  /** Under `Copy.today.status.noProgramTitle`; the state has no button (07 risk 4). */
  noProgramBody: "Your program starts once the quiz is done.",
  /** The Custom page's line when the time held falls after midnight. */
  customTomorrow: "Tomorrow, before your next action opens",
  cardFrontA11y: "{title}. Tap for why this works.",
  cardBackA11y: "Why this works. Tap to flip back.",
  /** The card back's first line: `Copy.today.card.flipHint` and the dimension's name. */
  cardBackHead: "{hint} · {dimension}",
  clockEarlier: "Earlier",
  clockLater: "Later",
  clockField: "Time, on the 24-hour clock",
  /** The bar over the number pad on the Custom page; the same key and word as me.ts (S4's fix). */
  clockDone: "Done",
  /** The score strip, spoken: the chart and the delta as one line. */
  scoreA11y: "{dimension}, {from} to {to}",
  /** The stage moment's and the rest state's chart, spoken. */
  chartA11y: "Your scores now, with where this program started",
} as const;
