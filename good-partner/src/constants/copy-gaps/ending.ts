// Lines S7 Letter and ending needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Each line names its proposed CMS path.
export const gaps = {
  /** paywallPage.sealedLetter.count: the room left under the note card. */
  letterCount: "{count} / {limit}",
  /** paywallPage.sealedLetter.sealError: the notice when Seal it did not save. */
  sealError: "Couldn't seal your letter. Try again.",
  /** paywallPage.sealedLetter.skipError: the notice when Skip did not save. */
  saveError: "Couldn't save that. Try again.",
  /** todayPage.programEnd.continueError: the notice when Continue did not save (the moment, the opened letter). */
  continueError: "Couldn't save that. Try again.",
  /** todayPage.programEnd.stagesDoneA11y: the four ticked stages, said as one. */
  stagesDoneA11y: "{count} stages done: {names}",
  /** todayPage.programEnd.graphA11y: the moment's graph, said as one. */
  momentGraphA11y: "{dimension} went from {from} to {to}",
} as const;
