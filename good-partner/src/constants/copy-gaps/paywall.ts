// Lines S6 Paywall needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Each line names its proposed CMS path. The rest of the paywall's lines are already `Copy.paywall` (Rulings §0.1).
export const gaps = {
  /** paywallPage.store.restoreFailed: the restore itself errored (`store.restoreError` is "found nothing"). */
  restoreFailed: "Couldn't restore right now. Try again later.",
  /** paywallPage.store.pending: the payment waits for approval (Ask to Buy); it opens the program on its own. */
  pending: "Your purchase is waiting for approval. Your program opens as soon as it's approved.",
  /** paywallPage.body.monthlyPrice: the other options sheet's one row, like `body.annualPrice`. */
  monthlyPrice: "{monthly} / month",
} as const
