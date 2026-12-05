// Lines S3a Onboarding screens needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Shaped as `Copy.onboarding`, so each lands in the `onboardingFlow` `v1:` group under the same path. The words are
// the lab's `aria-label`s where it has one.
export const gaps = {
  setup: {
    /** A stepper's minus, for the screen reader. */
    fewerA11y: 'Fewer {unit}',
    /** A stepper's plus, for the screen reader. */
    moreA11y: 'More {unit}',
    /** The bar over the iOS number pad (the lab's numpad still). */
    typingDone: 'Done',
  },
  intro: {
    /** The six tokens' group, for the screen reader. */
    dimensionsA11y: 'The six dimensions',
  },
  results: {
    /** The graph, said once: `{scores}` is the six `graphScore`s in config order. */
    graphA11y: 'Your six dimensions: {scores}. {startHere}: {dimension}.',
    graphScore: '{name} {score}',
    /** The analysis while it is written. */
    analysisLoadingA11y: 'Writing your analysis',
  },
} as const
