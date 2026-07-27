# Supabase Auth + Onboarding Migration Design

**Date:** 2026-05-26  
**Status:** Approved

## Overview

Replace the current SQLite-gated onboarding completion check with Supabase auth as the source of truth. Implement the `accountCreationStep` with native Apple and Google sign-in, email/password fallback, and an immediate SQLite → Supabase migration on sign-up. Add a sign-in shortcut on the welcome screen for returning users.

---

## 1. App Routing Gate

**Current:** `_layout.tsx` checks `useOnboardingState().completedAt` (SQLite) to decide between `<Wizard />` and `<AppTabs />`.

**New:** A `useAuth` hook subscribes to `supabase.auth.onAuthStateChange` and fetches the user's profile after session is established.

Routing logic in `AppShell`:

| State | Render |
|---|---|
| Loading (fonts, auth, profile) | `null` |
| No session | `<Wizard />` |
| Session + `profile.onboarding_completed_at` is null | `<Wizard />` |
| Session + `profile.onboarding_completed_at` set | `<AppTabs />` |

SQLite is no longer consulted for routing. `useOnboardingState` and `markComplete` are removed from `_layout.tsx`.

---

## 2. New Files

### `src/hooks/use-auth.ts`
Wraps `supabase.auth.onAuthStateChange`. On session change, fetches the profile row (`id`, `onboarding_completed_at`). Exposes `{ session, profile, isLoading }`.

### `src/utils/supabase/api/auth.ts`
Helper functions for auth operations:
- `signUpWithEmail(email, password)` → `supabase.auth.signUp`
- `signInWithEmail(email, password)` → `supabase.auth.signInWithPassword`
- `signInWithApple()` → `expo-apple-authentication` credential → `supabase.auth.signInWithIdToken`
- `signInWithGoogle()` → `@react-native-google-signin` credential → `supabase.auth.signInWithIdToken`

---

## 3. Account Creation Step

### UI Layout (social-first, collapsible email)

```
[Title from Sanity]
[Subtitle from Sanity]

[  Sign in with Apple  ]
[  Sign in with Google ]

──── or continue with email ────   ← tap to expand

[email field]         (hidden by default)
[password field]      (hidden by default)
[Create account]      (hidden by default)

[Already have an account? Sign in]  ← toggles sign-up/sign-in mode
```

### Returning user auto-advance
If a Supabase session already exists when this step is reached, call `onNext()` immediately (no UI shown).

### Sign-up vs sign-in toggle
A link below the email form switches mode. Label and submit button text update accordingly.

---

## 4. Migration — SQLite → Supabase

Triggered immediately on successful sign-up or sign-in within the account-creation step.

**Order of operations:**

1. Extract from wizard `answers`: `dimensionScores`, `blindspotDimension`, `livingSituation`, `relationshipState`, `matchedProgram`
2. `saveOnboardingResults(userId, { dimensionScores, blindspotDimension, livingSituation, relationshipState })` — updates `profiles` row, sets `onboarding_completed_at`
3. `enrollInProgram(userId, matchedProgram)` — inserts active row into `user_programs`
4. `nukeLocalDatabase(db)` — closes SQLite, deletes file, calls `reloadAppAsync`

On relaunch: `useAuth` sees session + `onboarding_completed_at` set → `AppTabs`. User lands with active program.

**Error handling:** If steps 2 or 3 throw, show inline error. Do not call `nukeLocalDatabase`. User retries — both Supabase calls are idempotent (upsert/insert-or-ignore patterns).

---

## 5. Welcome Screen Sign-In Shortcut

`WelcomeStepScreen` gets a secondary "Sign in" link below the main CTA.

`StepScreenProps` gains an optional `onSkipToSignIn?: () => void`. The wizard implements this as a jump to the `accountCreationStep` index in the flattened steps array, with the form pre-set to sign-in mode via a flag in `answers` (`answers._signInMode = true`).

Post-sign-in routing (handled by `_layout.tsx` via `useAuth`):

| Profile state | Result |
|---|---|
| `onboarding_completed_at` set | → `AppTabs` |
| Partial/no onboarding | → `Wizard` from start; account-creation step auto-advances |
| Fresh device, mid-onboarding | Same as above (no SQLite scratch state — start over) |

---

## 6. Packages to Install

- `expo-apple-authentication` — native Apple ID sheet
- `@react-native-google-signin/google-signin` — native Google sign-in dialog

---

## 7. Supabase Config Changes (`../supabase/config.toml`)

### Apple

The `[auth.external.apple]` section already exists but is disabled. Changes needed:

```toml
[auth.external.apple]
enabled = true
client_id = "com.goodpartner.app"   # app bundle ID for native signInWithIdToken
secret = "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)"
redirect_uri = ""                    # not needed for native token exchange
skip_nonce_check = false             # expo-apple-authentication provides a nonce
```

The `secret` value is the Apple private key (`.p8` file contents). This must be set in the local `.env` / Supabase secrets and in the production dashboard — **never committed**.

Apple also requires the bundle ID to be registered in the Apple Developer portal with "Sign In with Apple" capability enabled for the App ID.

### Google

No `[auth.external.google]` section exists. Add it:

```toml
[auth.external.google]
enabled = true
client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"   # iOS OAuth 2.0 client ID from Google Cloud Console
secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"
skip_nonce_check = true   # required for native Google Sign-In locally
```

The `client_id` here is the **iOS OAuth 2.0 client ID** (not the web client ID) created in Google Cloud Console. `@react-native-google-signin` also needs this ID passed as `iosClientId` in `GoogleSignin.configure()`.

### Redirect URLs

Add the app's deep-link scheme to `additional_redirect_urls` for email confirmation links:

```toml
additional_redirect_urls = ["https://127.0.0.1:3000", "goodpartner://"]
```

### `app.json` — Bundle ID & Plugins

Add the bundle identifier and required plugins for the native SDKs:

```json
"ios": {
  "bundleIdentifier": "com.goodpartner.app",
  "usesAppleSignIn": true
},
"android": {
  "package": "com.goodpartner.app"
},
"plugins": [
  ...existing plugins...,
  "expo-apple-authentication",
  "@react-native-google-signin/google-signin"
]
```

### Environment Variables Required

| Variable | Description |
|---|---|
| `SUPABASE_AUTH_EXTERNAL_APPLE_SECRET` | Apple `.p8` private key contents |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | iOS OAuth 2.0 client ID from Google Cloud Console |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | Google OAuth client secret (may be empty for PKCE flows) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Same iOS client ID — passed to `GoogleSignin.configure()` in the app |

---

## 8. Files Changed

| File | Change |
|---|---|
| `src/hooks/use-auth.ts` | New — Supabase session + profile hook |
| `src/utils/supabase/api/auth.ts` | New — sign-up/sign-in helpers |
| `src/app/_layout.tsx` | Replace SQLite gate with `useAuth` |
| `src/components/onboarding/steps/account-creation-step.tsx` | Full implementation |
| `src/components/onboarding/steps/welcome-step.tsx` | Add "Sign in" link, use `onSkipToSignIn` |
| `src/components/onboarding/wizard.tsx` | Add `onSkipToSignIn` handler, pass to steps |
| `src/components/onboarding/step-types.ts` | Add `onSkipToSignIn?: () => void` to `StepScreenProps` |
| `../supabase/config.toml` | Enable Apple auth, add Google auth section, update redirect URLs |
| `app.json` | Add bundle ID, `usesAppleSignIn`, plugin entries for native auth SDKs |
