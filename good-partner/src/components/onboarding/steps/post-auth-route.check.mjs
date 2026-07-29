// Self-check for post-auth-route. No test runner in this repo by design:
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/components/onboarding/steps/post-auth-route.check.mjs
import assert from 'node:assert/strict'
import { postAuthRoute } from './post-auth-route.ts'

// [alreadyOnboarded, hasQuizData, isLast] -> route
const cases = [
  // Fresh sign-up at the end of the quiz: mark onboarding complete.
  [false, true, true, 'complete'],
  // Same, but another step follows (paywall) — that step completes instead.
  [false, true, false, 'next'],
  // Signed in from the welcome screen, quiz never taken: send them to it.
  [false, false, true, 'restart'],
  [false, false, false, 'restart'],
  // Returning user who already onboarded: never restart, never re-save.
  [true, false, true, 'complete'],
  [true, false, false, 'next'],
  [true, true, true, 'complete'],
]

for (const [alreadyOnboarded, hasQuizData, isLast, expected] of cases) {
  assert.equal(
    postAuthRoute({ alreadyOnboarded, hasQuizData, isLast }),
    expected,
    `onboarded=${alreadyOnboarded} quiz=${hasQuizData} last=${isLast}`
  )
}

console.log('post-auth-route: all cases pass')
