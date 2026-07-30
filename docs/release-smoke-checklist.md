# Release smoke checklist

The manual pass. Everything here is a flow **no script can reach** — a real keychain, a real
APNs permission dialog, a real StoreKit sandbox, a real overlay being tapped. Anything that
*can* be scripted lives in the automated tiers instead; run those first:

```bash
cd good-partner
npm run check:all      # typecheck → lint → logic checks → content → DB loop + RLS
```

`check:all` needs the local Supabase stack running (`supabase start` from the repo root) and
`.env.local` present. Design and rationale: `docs/superpowers/specs/2026-07-30-smoke-test-suite-design.md`.

Needs a **dev build**, not Expo Go — local notifications and IAP are both unreliable there:

```bash
cd good-partner && npx expo run:ios
```

Every item is confirmed by observation, not assumed.

---

## 0. Before you start

- [ ] `npm run check:all` is green.
- [ ] **Nothing signs you in automatically.** Launch on a clean install and confirm you land on
      welcome, not Today. `ensureDevSession()` used to auto-sign-in as the seeded
      `test@goodpartner.local` user in dev — it was deleted in `56159ca`, but if anything like it
      returns, §1 and §2 pass for the wrong reason and tell you nothing.

## 1. First run — the onboarding path

- [ ] Delete the app. Fresh install → the welcome step appears (not a blank screen, not Today).
- [ ] Walk the quiz. One question per screen; the preamble appears once, on the first question.
- [ ] Progress bar advances and does not exceed 100% on the last question.
- [ ] Results step: the spider graph draws six axes with visibly different values — not a dot,
      not a regular hexagon (a hexagon means every dimension scored the same, usually a content
      problem `check:content` would have caught).
- [ ] The program offered matches the weakest dimension shown on the graph.
- [ ] Program overview → free week CTA → account creation.
- [ ] Paywall → **close it**. If there is no way to dismiss, stop: the RevenueCat dashboard
      paywall has its close button disabled and every user is trapped here.
- [ ] Tabs appear immediately after onboarding, without a manual refresh or relaunch.

## 2. Auth

- [ ] **Persistence:** sign in → force-quit → relaunch. Still authed, lands on Today, no
      flash of the welcome step.
- [ ] Apple sign-in completes and lands on Today.
- [ ] Google sign-in completes and lands on Today. *(Unexercised on a device as of 2026-07-30 —
      if this fails, check `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` is the exact reverse of
      `iosUrlScheme` in `app.json`.)*
- [ ] Welcome → "already have an account" → sign in → skips the quiz, does not re-run onboarding.
- [ ] Sign out → back to welcome, and a relaunch stays at welcome.

## 3. Onboarding resume

- [ ] Start a fresh onboarding, answer 3–4 questions, force-quit mid-quiz.
- [ ] Relaunch → lands on **the same question**, earlier answers still selected.
      A jump back to question 1 means the SQLite cursor no longer matches a flattened step id
      (`flatten-steps.check.mjs` covers the pure logic; this covers the round trip through SQLite).

## 4. The daily loop

- [ ] Today shows the day's action with a title, description and duration.
- [ ] The day counter reads correctly on day 6+ (`Day 6 of 20`, not `Day 1 of 20`).
- [ ] Complete the action → celebration overlay → dismiss → Today shows the done-today state.
- [ ] The completion survives a relaunch (it is not just optimistic local state).
- [ ] Completing twice in one day is impossible — no second CTA, no duplicate row.
- [ ] **Day 5 — two events in a row.** Reach a day-5 completion: `action_complete` *and*
      `week_complete` are enqueued. Dismiss the first → the second appears → dismiss it →
      you land back on Today. A blank overlay with no way out is the regression that already
      shipped once; it is the single most important item in this section.
- [ ] Day 20: `program_complete` only, and Today then shows the program-complete state rather
      than an empty action card.
- [ ] Streak count matches the number of consecutive days completed.

## 5. Celebration motion

- [ ] Complete an action → the day's tick springs up in the accent, a success haptic fires on
      settle, and the celebration screen cascades in rather than appearing all at once.
- [ ] Day 5 — both events play in sequence: the first fades in, dismissing it cross-fades
      straight into the second (neither ever renders blank), and the finished week's five ticks
      flare to the accent in order before settling back to ink.
- [ ] Day 20 — the accent wash blooms behind the screen, all twenty ticks draw left-to-right,
      the numeral counts up to meet them, and a doubled heavy haptic fires.
- [ ] Repeat all three with **Reduce Motion on** (Settings → Accessibility) — same end states,
      reached instantly with no animation. The haptics still fire regardless; a haptic is not
      motion.
- [ ] The overlay fades in rather than cutting straight to the celebration, and the reflection
      pills give a press scale and a selection haptic under the finger.

## 6. Reminders

*(Carried over from `docs/superpowers/plans/2026-07-29-daily-reminders.md` step 4.)*

- [ ] Profile shows the reminder card, switch off, no time pills.
- [ ] Toggle on → iOS permission dialog → accept → three time pills, Evening selected.
- [ ] Tap Morning → the selection moves.
- [ ] Toggle off → pills disappear.
- [ ] Toggle on, accept, background the app → Settings › Notifications › good-partner is enabled.
- [ ] **Deny:** delete the app, reinstall, toggle on, **decline** → the switch returns to off and
      the "notifications are turned off" line appears with a working Open settings link.
- [ ] **Recovery from denied:** from that state, tap Open settings, enable notifications, swipe
      back. The banner clears, the pills appear, and the window is actually armed — not just the
      UI updating.
- [ ] **Offline launch (the most important one):** arm reminders, force-quit, airplane mode,
      relaunch, then background and foreground. The pending notifications must **survive**. A
      stale `progress === undefined` used to cancel the whole window with nothing left to re-arm it.

The reminder firing at its chosen time is not practical to observe in one session. To check the
schedule, temporarily add a `"00:01"`-style preset in Sanity (takes effect on the next app open,
no rebuild) — or temporarily log
`(await Notifications.getAllScheduledNotificationsAsync()).length` at the end of `applySync` and
confirm 13 or 14. **Remove it before committing:** the repo is at zero lint warnings and has no
`console.log`s.

## 7. Degraded paths

- [ ] **Airplane-mode cold launch** while signed in → an error with a retry, *not*
      "No active program — complete onboarding" (that wording pushes a paying user back through
      the wizard on a network blip).
- [ ] Retry after re-enabling the network recovers without a relaunch.
- [ ] Profile with no `dimension_scores` → an explanatory empty state, not a collapsed graph.
- [ ] Publish a change in Sanity Studio → it appears in the app within a few seconds (the dev
      sync poll), without a rebuild.

## 8. Paywall — sandbox

- [ ] Paywall lists the offering's packages with prices.
- [ ] Sandbox purchase completes → the Pro pill appears on Profile.
- [ ] `profiles.subscription_status` is written (check the row; the client mirror is the only
      writer until a RevenueCat webhook exists, so a silent failure here is invisible in the UI).
- [ ] Restore purchases on a second install recovers Pro.
- [ ] Manage subscription → Customer Center opens.
- [ ] With no RevenueCat key configured, the paywall degrades to a skippable screen rather than
      blocking onboarding.

---

## Known gaps this checklist does not cover

- Re-engaging a user who has not opened the app for over two weeks — the reminder window lapses
  by design; needs a server.
- Programs 3–8 do not exist as Sanity documents, so program ranking only ever chooses between two.
- The Programs tab is delisted; `app/programs/*` is unreachable from the UI.
