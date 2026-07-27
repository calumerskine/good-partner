# Onboarding Auth Flow — Design Spec
_2026-05-26_

## Problem

The account creation step was responsible for too many things: authenticating the user, migrating SQLite quiz data to Supabase, setting `onboarding_completed_at`, and reloading the app via `nukeLocalDatabase`. This caused a persistent loop/white-screen bug because the reload and `onboarding_completed_at` update relied on a `session` value captured in a stale React closure — `session` was always `null` at the time the callback executed, so `onboarding_completed_at` was never set and the app reloaded into the wizard again.

## Goal

- Remove the nuke/reload mechanism entirely.
- Account creation step handles auth only (plus minimal post-auth save).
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

---

## Design

### Single source of truth

`profile.onboarding_completed_at` (Supabase). Set by `saveOnboardingResults` (quiz data present) or a direct `.update()` call (no quiz data). Never set outside of these two paths.

### Routing — `_layout.tsx`

`session` is passed to `Wizard`. Routing logic:

```
session && profile.onboarding_completed_at  →  AppTabs
authLoading                                 →  null (splash covers this)
otherwise                                   →  Wizard
```

`handleComplete` no longer calls `nukeLocalDatabase`. The completion step in the current CMS flow calls `onNext()` (not `onComplete`) since it is not the last step — so `handleComplete` is effectively unused. Remove the nuke call.

Remove `nukeLocalDatabase` and the `sqlite/client` import from `_layout.tsx`.

### `useAuth` — add `refreshProfile`

**Do not rely on `refreshSession()` to re-fetch profile data.** `supabase.auth.refreshSession()` refreshes the JWT but does not guarantee `onAuthStateChange` will re-query the `profiles` table. If it doesn't trigger, the profile state in `useAuth` stays stale and the user is stuck on the spinner indefinitely.

Instead, `useAuth` exposes an explicit `refreshProfile(userId: string): Promise<void>` function:

```ts
const refreshProfile = useCallback(async (userId: string) => {
  const p = await fetchProfile(userId)
  setProfile(p)
}, [])
```

This is called imperatively from `account-creation-step.tsx` after the Supabase profile row is written, giving a guaranteed, synchronous profile state update before `onNext()` is called.

### Wizard — `wizard.tsx`

**1. Accept `session` prop**

`_layout.tsx` passes `session` down. Used only in hydration and loading state.

**2. Hydration: skip welcome for authenticated users**

```
session exists + no SQLite saved state   →  start at step 1
session exists + SQLite saved at step N  →  start at max(1, N)
no session + SQLite saved state          →  start at saved step
no session + no SQLite saved state       →  start at step 0
```

Welcome (step 0) is only shown to unauthenticated users who haven't started. This prevents the welcome screen from flashing for authenticated users.

**3. Loading state when past last step**

When `currentStep >= steps.length`, return a centered `ActivityIndicator` instead of `null`. This covers the async gap between `onNext()` and the profile state updating in `useAuth`.

**4. Auth loading guard**

If `authLoading` is true during hydration, do not render the Wizard at all (return `null`). `_layout.tsx` already returns `null` for this case — the splash overlay covers it. This prevents the welcome screen flash on cold boot while Supabase reads the session from async storage.

### Account creation step — `account-creation-step.tsx`

Handles: auth + post-auth profile write + imperative profile refresh. No nuke, no reload.

**Resilient sequence for `handleAuth` (button press path)**

```
1. setLoading(true), clear error state
2. Call auth function → data.session.user.id  (fresh userId, no closure)
   CATCH "User already registered" → fallback to signIn with same credentials
3. Fetch profile to check onboarding_completed_at
4. If not complete:
   a. dimensionScores present → saveOnboardingResults(userId, ...) — sets onboarding_completed_at
   b. no dimensionScores      → supabase.update({ onboarding_completed_at })
5. useAuth.refreshProfile(userId)  ← imperative, guaranteed update
6. onNext()
   → currentStep = steps.length → Wizard shows spinner
   → profile state is already updated → onboardingComplete = true → AppTabs

CATCH (any step 3-5 failure):
  - User is authenticated but profile write failed
  - Check: does session exist? If yes, show retry message:
    "Account created, but we couldn't save your progress. Tap to retry."
  - Allow retry from step 3 (don't re-auth)
  - setLoading(false)
```

All network calls use `userId` from the fresh API response — no React closure, no stale `session`.

**`useEffect([], [])` (already-signed-in path)**

Fires once on mount. If a session already exists (user returns to this step after doing the quiz in the skip flow):

```
1. getSession() → userId
2. Fetch profile
3. If onboarding_completed_at already set → refreshProfile(userId) → onNext()
4. If not set → same save logic as handleAuth steps 4-6
```

Guard: track a `hasRun` ref to ensure this effect never executes twice (e.g., if the component briefly unmounts/remounts).

**Remove**
- `nukeLocalDatabase` import and all calls
- `runMigration` function (logic absorbed into `handleAuth` and `useEffect`)
- `onComplete` / `isLast` props (no longer used)

### `saveOnboardingResults` — `utils/supabase/api/onboarding.ts`

Restore `onboarding_completed_at: new Date().toISOString()` to the update payload. This was removed during debugging; it belongs here.

### Completion step — `completion-step.tsx`

Already fixed: calls `onNext()` when `isLast = false` (current CMS position), `onComplete()` only when last. No further changes needed.

---

## Data flows

### Path A — Normal flow (quiz → account creation)

```
welcome → quiz → ... → completionStep (onNext) → accountCreationStep
user taps "Create account"
  → signUpWithEmail → userId (fresh)
  → profile: not complete, dimensionScores present
  → saveOnboardingResults → onboarding_completed_at written to Supabase
  → refreshProfile(userId) → profile state updated immediately
  → onNext → spinner (brief) → onboardingComplete = true → AppTabs
```

### Path B — Skip to sign up (welcome → account creation directly)

```
welcome → tap "sign in" → accountCreationStep (last step)
user taps "Create account"
  → signUpWithEmail → userId (fresh)
  → profile: not complete, no dimensionScores
  → .update({ onboarding_completed_at })
  → refreshProfile(userId) → profile state updated
  → onNext → spinner (brief) → AppTabs
```

_This user hasn't done the quiz. They enter the app directly. Intentional — they signed up deliberately._

### Path C — Existing user, onboarding complete

```
welcome → tap "sign in" → accountCreationStep
user taps "Sign in"
  → signInWithEmail → userId (fresh)
  → profile: onboarding_completed_at already set
  → refreshProfile(userId) → profile confirmed complete
  → onNext → spinner (brief) → AppTabs
```

### Path D — Existing user, onboarding incomplete

```
Same as Path B but signIn instead of signUp.
  → profile: not complete
  → .update({ onboarding_completed_at })
  → refreshProfile(userId) → AppTabs
```

### Path E — Auth succeeds, profile write fails

```
  → signUpWithEmail → OK
  → saveOnboardingResults → NETWORK ERROR
  → catch: session exists, profile write failed
  → show error: "Account created, couldn't save progress. Tap to retry."
  → retry from step 3 (no re-auth)
```

---

## Error states

| Scenario | UI behaviour |
|----------|-------------|
| Auth fails (wrong password, server error) | Existing error state — show message, stay on step |
| Auth succeeds, profile write fails | Show retry message; retry skips re-auth |
| Profile already exists on sign-up attempt | Fallback to sign-in with same credentials |
| `refreshProfile` fails | Log error, still call `onNext()` — worst case user lands on spinner then eventually resolves |

---

## Files changed

| File | Change |
|------|--------|
| `src/hooks/use-auth.ts` | Add `refreshProfile(userId)` |
| `src/app/_layout.tsx` | Pass `session` to Wizard; remove nuke; remove sqlite import |
| `src/components/onboarding/wizard.tsx` | Add `session` prop; update hydration; loading spinner for `currentStep >= steps.length` |
| `src/components/onboarding/steps/account-creation-step.tsx` | Auth + save + `refreshProfile`; no nuke; `useEffect([])` also runs save logic with `hasRun` guard |
| `src/utils/supabase/api/onboarding.ts` | Restore `onboarding_completed_at` to `saveOnboardingResults` |
| `src/components/onboarding/steps/completion-step.tsx` | No further changes (already fixed) |

## Out of scope

- Clearing SQLite after onboarding (deferred by user request)
- In-app quiz flow for users who skipped the pre-auth quiz
- Token refresh rate optimisation
