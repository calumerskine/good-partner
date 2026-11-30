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
- [ ] In a round, pick on card 1: it slides off to the left, turning a little, while card 2
      comes forward; no card is on screen at rest for a frame before the slide starts. Back from
      card 2: card 1 comes in from the left over card 2. Do it in all six rounds.
- [ ] Progress bar advances and does not exceed 100% on the last question.
- [ ] Results step: the spider graph draws six axes with visibly different values — not a dot,
      not a regular hexagon (a hexagon means every dimension scored the same, usually a content
      problem `check:content` would have caught).
- [ ] The program offered matches the weakest dimension shown on the graph.
- [ ] Results → Preview: a plain pan to the overview; the program's card does not travel or
      change size on the way, and the header looks like the card that was there. Back pans back.
- [ ] Program overview → free week CTA → account creation.
- [ ] Trial step: it **asks for nothing**. A price, a plan list or a purchase sheet here means
      the onboarding step is still rendering the old paywall. It shows the timeline (Today →
      billing day) and a single CTA that just advances.
- [ ] Trial ↔ bridge, forward and back three times: no flash of either step as it comes in, and
      a bridge scrolled down before going back is cut off at the top row's edge as it pans away,
      not drawn over the top of the screen.
- [ ] Tabs appear immediately after onboarding, without a manual refresh or relaunch.
- [ ] After the commit, open Profile: the scores are there, not "Take the quiz".

## 2. Auth

- [ ] **Persistence:** sign in → force-quit → relaunch. Still authed, lands on Today, no
      flash of the welcome step.
- [ ] Apple sign-in completes and lands on Today.
- [ ] Google sign-in completes and lands on Today. *(Unexercised on a device as of 2026-07-30 —
      if this fails, check `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` is the exact reverse of
      `iosUrlScheme` in `app.json`.)*
- [ ] Welcome → "already have an account" → sign in → skips the quiz, does not re-run onboarding.
- [ ] Sign out (Profile, foot of the page → confirm) → the app reloads to welcome, and a
      relaunch stays at welcome. No reminder arrives for the signed-out account, and a Google
      sign-in afterwards shows the account picker.

## 3. Onboarding resume

- [ ] Start a fresh onboarding, answer 3–4 questions, force-quit mid-quiz.
- [ ] Relaunch → lands on **the same question**, earlier answers still selected.
      A jump back to question 1 means the SQLite cursor no longer matches a flattened step id
      (`flatten-steps.check.mjs` covers the pure logic; this covers the round trip through SQLite).

## 3a. Quiz retake

- [ ] Onboarded, with a program, scores nulled (`update profiles set dimension_scores = null where
      id = '<id>'` on the local stack, then relaunch): Profile → "Take the quiz" opens the first
      question with a × at the top right. × returns to **Profile**. Android: hardware back on the
      first question does the same.
- [ ] Same account, take the quiz to the scores: the button reads "Continue"; it returns to
      Profile, which now shows the scores. The active program and its day are unchanged. No "first
      week free" screen, no program pick, no commit.
- [ ] Onboarded with no program (`delete from user_programs where user_id = '<id>'`, relaunch):
      Today → "Finish the quiz" → × returns to **Today**. Taken to the end: program pick, then the
      commit screen with no "first week free" screen between, then Today with day 1.
- [ ] Start a retake, answer two questions, ×, sign out: the next onboarding opens on welcome with
      no answers filled in.

## 4. The daily loop

- [ ] Today shows the day's action with a title, description and duration.
- [ ] The day's button sits under the card and scrolls with it (at a large text size, scroll
      Today: the button moves with the card). In the error, no-program and program-complete
      states the button stays pinned under the scroll area.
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

## 4a. First run — the bridge

*(The bridge is authored as the last `onboardingFlow` step; `check:content` asserts at most one
`bridgeStep` and that it is last — this section is the device-level pass on what that step
actually shows.)*

- [ ] Fresh account, walk the quiz through to the end → the bridge is the last screen before the
      tabs appear (not mid-quiz, not skipped).
- [ ] The ruler on the bridge shows dots, not ticks (see accepted-behaviour note below —
      this is the decided default, not a regression to "fix" to a blank ruler).
- [ ] The day numeral is grey, not the accent.
- [ ] The insight names the right dimension and score (matches the weakest axis on the results
      spider graph).
- [ ] The day-one action card is shown with no button on it.
- [ ] Tap the CTA ("Begin day 1"): a haptic buzz fires and the button shows a spin while it
      enrolls.
- [ ] The commit cuts to Today (no pan, nothing flies from the bridge). Today rises once, in
      order: numeral and streak, the week track with day one lit in the accent, the card, "Begin
      day 1" under it, Shuffle; the tab bar rises with them, not after. The card was not dealt
      again.
- [ ] The CTA copy reads "Begin day 1", not generic onboarding copy.
- [ ] Complete day one → Today returns to its normal (non-first-run) copy.
- [ ] Complete day one, then leave the app **open past midnight** and return to Today: the CTA
      must not still read "Begin day 1", and Today does not rise again (the new day's card is
      dealt as on any new day). The arrival from onboarding is spent by the first open day that
      mounts with it; the copy is gated separately on `completedActions === 0`.
- [ ] Repeat the whole pass with **Reduce Motion on** — same end states.

**Accepted, not a bug — do not re-report:**
- `RulerProgress`'s default `variant` stays `"dots"` (decided in `dec0544`). The bridge screen
  passes no `variant`, so it hands over dots, not a blank ruler — this is intentional.
- The three celebration events (`action`/`week`/`program`-complete) pass `reveal` but no
  `variant`, so no ticks render on those reveals — **currently invisible by design**, not a
  regression.
- Today passes `variant={progressStyle}`, which resolves to `"ruler"`, so first-run Today does
  still draw its ticks — only the three celebration reveals above are affected.
- **Relaunching before completing day one replays the first-run entrance.** First-run is
  derived from `completedActions === 0`, and `current_day` only advances on completion, so this
  can happen at most once per launch until the first action is done — expected, not a bug.

## 4b. Next program

Needs the local stack. The screen is in the
capture gallery as `next.offer`, `next.locked`, `next.empty` and `next.error`; this is the pass on
a device.

- [ ] Seed a profile with curiosity lowest and presence second, enrolled in program 1. Complete it
      (seed 19 completions with SQL, keep day 20 in the app), then finale → Today → "Choose your
      next program".
- [ ] Choose thriving: the best match is "Staying curious" (P5), "Someone they can count on" (P6)
      leads "Or start with", and "Going further together" is a locked row reading "Unlocks after 1
      more program".
- [ ] Back returns to Today, and nothing was written (`user_programs` and `profiles` unchanged).
- [ ] Go up again and start P5: Today shows **first-run** for the new program (the ruler draws,
      "Begin day 1"), not the old board.
- [ ] Mark P5 complete in SQL and go up again as thriving: "Going further together" is the best
      match (5 → 8, two done).
- [ ] As strained with 2 and 7 done: the empty state shows under the state control, and its button
      goes back to Today.
- [ ] Flipping the state control re-deals the offer quickly (under about 300 ms), however often.
- [ ] A failed start (network off) keeps the choice and shows the error under the card; a second
      press retries.
- [ ] Repeat with **Reduce Motion on** and with the Android back button.

## 4c. The board and the week sheet

- [ ] Today → the Board piece: each week's theme line has room above its row of five and the
      weeks sit clear of each other; there is room above the first week and below the last,
      before the diary. Not cramped at the largest text size.
- [ ] The bridge's board (onboarding, under "Why this one") has the same room between weeks.
- [ ] A week-end celebration's board is unchanged: the rows sit as tightly as before.
- [ ] A future week's sheet (tap a week ahead): a kept day is a card with a mint check in the
      middle and no title; today's card shows its token and title with a lavender edge; days
      ahead are face down. VoiceOver reads "Day 3, kept" for a kept day.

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

The gate is account age, so the only way to reach it on a device is to move the account's
clock: update `profiles.created_at` (and the matching `auth.users.created_at` — the app reads
the session's) to 8 days ago, then relaunch.

- [ ] Days 1–7, no subscription: every tab works, no paywall on launch.
- [ ] Complete the first week's five actions → the celebrations play, then the paywall appears
      **once**, dismissible. Dismiss it → back on Today, and completing day 6 does not show it
      again.
- [ ] Age the account past 7 days → relaunch → the paywall stands in front of every tab and
      has no dismiss.
- [ ] Purchase from that hard gate → the tabs appear without a relaunch.
- [ ] Kill the network, then relaunch aged past 7 days: the offering cannot load, so the screen
      must offer a way through rather than trapping a user behind an empty plan list.
- [ ] Paywall lists the offering's packages with prices.
- [ ] Sandbox purchase completes → the Pro pill appears on Profile.
- [ ] `profiles.subscription_status` is written (check the row; the client mirror is the only
      writer until a RevenueCat webhook exists, so a silent failure here is invisible in the UI).
- [ ] Restore purchases on a second install recovers Pro.
- [ ] Manage subscription → Customer Center opens.
- [ ] With no RevenueCat key configured, the gate never engages at all — an account aged past
      7 days still gets the tabs. There is nothing to sell, so there is nothing to block for.

---

## Known gaps this checklist does not cover

- Re-engaging a user who has not opened the app for over two weeks — the reminder window lapses
  by design; needs a server.
- The Programs tab is delisted; `app/programs/*` is unreachable from the UI.
