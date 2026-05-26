# Onboarding Auth Flow — Design Spec
_2026-05-26_

## Problem

The account creation step was responsible for too many things: authenticating the user, migrating SQLite quiz data to Supabase, setting `onboarding_completed_at`, and reloading the app via `nukeLocalDatabase`. This caused a persistent loop/white-screen bug because the reload and `onboarding_completed_at` update relied on a `session` value captured in a stale React closure — `session` was always `null` at the time the callback executed, so `onboarding_completed_at` was never set and the app reloaded into the wizard again.

## Goal

- Remove the nuke/reload mechanism entirely.
- Account creation step handles auth only.
- A single source of truth (`profile.onboarding_completed_at`) determines whether onboarding is complete.
- After authentication: incomplete onboarding → wizard at step 1; complete onboarding → main app.
- SQLite state is left untouched.

## CMS Flow (for reference)

```
0  welcomeStep
1  quizStep        ← "step after welcome"
2  quizStep
3  quizStep
4  quizStep
5  quizStep
6  dimensionsStep
7  spiderGraphStep
8  programGenerationStep
9  completionStep
10 accountCreationStep   ← last step
```

`accountCreationStep` is the final step. Calling `onNext()` here sets `currentStep = steps.length`.

## Design

### Single source of truth

`profile.onboarding_completed_at` (Supabase). Set by `saveOnboardingResults` (quiz data present) or a direct `.update()` call (no quiz data). Never set outside of these two paths.

### Routing — `_layout.tsx`

Unchanged logic, but `session` is now passed to `Wizard`:

```
session && profile.onboarding_completed_at  →  AppTabs
otherwise                                   →  Wizard
```

`handleComplete` (the `onComplete` callback passed to Wizard) no longer calls `nukeLocalDatabase`. The completion step in the current CMS flow calls `onNext()` (not `onComplete`) since it is not the last step — so `handleComplete` is effectively unused in the current flow. Remove the nuke call; leave the callback as a no-op or remove it.

Remove `nukeLocalDatabase` and the `sqlite/client` import from `_layout.tsx`.

### Wizard — `wizard.tsx`

Two changes:

**1. Accept `session` prop**

`_layout.tsx` passes `session` down. Used only in hydration.

**2. Hydration: skip welcome for authenticated users**

```
session exists + no SQLite saved state   →  start at step 1
session exists + SQLite saved at step N  →  start at max(1, N)
no session + SQLite saved state          →  start at saved step
no session + no SQLite saved state       →  start at step 0
```

Welcome (step 0) is only shown to unauthenticated users who haven't started onboarding.

**3. Loading state when past last step**

When `currentStep >= steps.length`, return a centered `ActivityIndicator` instead of `null`. This prevents the white screen during the async gap between `onNext()` and the profile refresh resolving.

### Account creation step — `account-creation-step.tsx`

Reduced to two responsibilities: authenticate the user and call `onNext()`. All migration logic moves here but without any nuke/reload.

**`handleAuth` (button press path)**

```
1. Call auth function → get data.session.user.id (fresh, no closure)
2. Fetch profile to check onboarding_completed_at
3. If not complete:
   a. If dimensionScores present → saveOnboardingResults (sets onboarding_completed_at)
   b. If no dimensionScores → direct supabase .update({ onboarding_completed_at })
4. supabase.auth.refreshSession()
   → triggers onAuthStateChange → fetchProfile → profile updated in useAuth
5. onNext()
   → currentStep = steps.length → Wizard shows spinner
   → profile update arrives → onboardingComplete = true → AppTabs
If already complete (step 2): skip step 3, go straight to refreshSession + onNext
```

All operations use `userId` from the fresh API response — no React closure, no stale `session`.

**`useEffect([], [])` (already-signed-in path)**

Fires on mount. If a session already exists (user returns to this step after doing the quiz in the skip flow):

```
1. getSession() → userId
2. Same save logic as handleAuth (check profile, save if needed)
3. refreshSession()
4. onNext()
```

This ensures quiz data is saved when the wizard auto-advances through account creation.

**Remove**
- `nukeLocalDatabase` import and all calls
- `runMigration` function (logic absorbed into `handleAuth` and the `useEffect`)
- `onComplete` / `isLast` props (no longer used)

### `saveOnboardingResults` — `utils/supabase/api/onboarding.ts`

Restore `onboarding_completed_at: new Date().toISOString()` to the update payload. This was removed during debugging; it belongs here.

### Completion step — `completion-step.tsx`

Already fixed: calls `onNext()` when `isLast = false` (current CMS position), `onComplete()` only when last. No further changes needed.

## Data flows

### Path A — Normal flow (quiz → account creation)

```
welcome → quiz → ... → completionStep (onNext) → accountCreationStep
user taps "Create account"
  → signUpWithEmail → userId (fresh)
  → profile check: not complete
  → saveOnboardingResults (sets onboarding_completed_at)
  → refreshSession → onAuthStateChange → fetchProfile → profile updated
  → onNext → currentStep = 11 → spinner
  → profile arrives: onboarding_completed_at set → AppTabs
```

### Path B — Skip to sign up (welcome → account creation directly)

```
welcome → tap "sign in" → accountCreationStep (last step)
user taps "Create account"
  → signUpWithEmail → userId (fresh)
  → profile check: not complete
  → no dimensionScores → direct .update(onboarding_completed_at)
  → refreshSession → profile updated
  → onNext → spinner → AppTabs
```

_Note: this user hasn't done the quiz. They are in the app. This is intentional — they signed up deliberately. Quiz data can be gathered in-app if needed._

### Path C — Skip to sign up, then do quiz (if Path B is blocked by incomplete check)

Only relevant if the product later gates app access on quiz completion. Not in current scope.

### Path D — Existing user, onboarding complete

```
welcome → tap "sign in" → accountCreationStep
user taps "Sign in"
  → signInWithEmail → userId (fresh)
  → profile check: onboarding_completed_at already set
  → refreshSession → onAuthStateChange → profile fetched (already complete)
  → onNext → spinner briefly → onboardingComplete = true → AppTabs
```

### Path E — Existing user, onboarding incomplete

```
Same as Path B but with sign-in instead of sign-up.
Profile has no onboarding_completed_at.
→ direct .update(onboarding_completed_at)
→ refreshSession → AppTabs
```

## Files changed

| File | Change |
|------|--------|
| `src/app/_layout.tsx` | Pass `session` to Wizard; remove nuke from `handleComplete`; remove sqlite import |
| `src/components/onboarding/wizard.tsx` | Add `session` prop; update hydration logic; loading spinner for `currentStep >= steps.length` |
| `src/components/onboarding/steps/account-creation-step.tsx` | Auth + save only; no nuke; `useEffect([])` also runs save logic |
| `src/utils/supabase/api/onboarding.ts` | Restore `onboarding_completed_at` to `saveOnboardingResults` |
| `src/components/onboarding/steps/completion-step.tsx` | No further changes (already fixed) |

## Out of scope

- Clearing SQLite after onboarding (deferred by user request)
- In-app quiz flow for users who skipped the pre-auth quiz
- Token refresh rate / `refreshSession()` latency optimisation
