// Lines S3b Account and sign-in needs that the CMS does not have yet. Wave 4 moves each into the Studio; list every key in the hand-back.
// Shaped as `Copy.onboarding`, so each lands in `onboardingFlow.account` / `.signIn` under the same path.
export const gaps = {
  account: {
    /** No network, or a failure the app cannot name. */
    failed: "That didn't go through. Check your connection and try again.",
    /** The auth server's mail limit. */
    rateLimited: 'Too many emails just now. Wait a minute and try again.',
    /** Signed in, but the profile or the run did not save; the retry sits under it. */
    saveFailed: "You're signed in, but your answers didn't save. Try again.",
  },
  signIn: {
    /** A sign-in mail to an address with no account. */
    noAccount: "There's no account for that email yet.",
    /** The link in the mail was spent or too old. */
    expired: 'That link has expired. Enter the code, or send it again.',
    /** The mail went again. */
    resent: 'Sent. Check your email.',
    /** The code field, for the screen reader. */
    codeLabel: '6-digit code',
    codePlaceholder: '000000',
  },
} as const
