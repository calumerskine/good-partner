// Lines S2 Program screen needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Each line names its proposed CMS path. The three tile lines are S1's too (Rulings §0.1): same keys, same words.
export const gaps = {
  /** todayPage.programScreen.backA11y: the live form's back icon. */
  backA11y: "Back to Today",
  /** todayPage.position.tileDone: a done tile, spoken. */
  tileDone: "Action {n} of {total}, done",
  /** todayPage.position.tileCurrent: the current tile, spoken. */
  tileCurrent: "Action {n} of {total}, today's",
  /** todayPage.position.tileLater: a later tile, spoken. */
  tileLater: "Action {n} of {total}",
  /** todayPage.programScreen.stageLocked: said before a locked stage's title. */
  stageLocked: "Locked",
  /** todayPage.programScreen.doneActionSub: the done-action sheet's line under the title. */
  doneActionSub: "{number} · {stage}",
  /** todayPage.programScreen.whyLine: the sheet's Why this works label with the dimension. */
  whyLine: "{label} · {dimension}",
  /** todayPage.feedback.noteSaveFailed: the note editor's notice after a failed save. */
  noteSaveFailed: "Couldn't save your note. Try again.",
} as const;
