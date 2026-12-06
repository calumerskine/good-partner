---
name: release-smoke-checklist
description: The manual device pass for the v1 app before a build goes to anyone, grouped by flow (sections follow docs/flows.md), each item one checkable line with where it came from. Gathered from the v1 build's slice specs, fix reports and screen reviews (2026-12-06). Read before a device pass or a TestFlight build.
---

# Release smoke checklist

The manual pass. Everything here is something **no script can reach**: a real keychain, a real
permission prompt, a real StoreKit sandbox, a real keyboard, motion and haptics in the hand. Anything
that can be scripted lives in the automated tiers (`docs/commands.md`); run those first. Sections
follow the flows in `docs/flows.md`. Every item is confirmed by observation, not assumed.

Where an item came from, in brackets: `NN §n` or `NN AB` is slice spec
`docs/superpowers/specs/2026-12-05-v1-app-build-NN-*.md` (its "Left for the device pass" section, or a device note
in its "As built"); `arch` its architecture §10; `rev today`, `rev program`, `rev me`, `rev paywall`
the screen reviews `docs/superpowers/reviews/2026-12-05-v1-app-build-screens-*.md`; `runtime`, `fix-a`,
`fix-b`, `tidy` the reports of the runtime fixes, the two review fix builders and the wave 4 tidy
pass (summarised in the build ledger); `ledger` the ledger itself.

Nothing below has been run on a phone. The gallery frames in `docs/design/screenshots/` were taken
on an iOS 26.3 simulator; they show layout, not feel.

---

## 0. Preconditions

- [ ] **The build launches on an iOS 27 phone.** The launch blocker ("UIScene life cycle is required
      for apps built with this SDK") was cleared on 2026-12-06 with `expo-build-properties` and
      `ios.enableSceneSupport`, and seen on the iOS 27.2 and 26.3 simulators only. On the phone also
      open the app from cold through a `goodpartner://` link and through the Google sign-in return:
      under the scene life cycle those arrive by a different route. (blocked list row 7, ledger
      ruling 44)
- [ ] From `good-partner/`: `npm run typecheck`, `npm run lint`, `npm run check` green; `npm run check:db`
      green against a local stack started from the main checkout. (commands)
- [x] The `revision` dataset written (2026-12-06) and `npm run check:content` clean: 9500 of 9500. (04 AB)
- [ ] A development build, not Expo Go (local notifications and purchases are unreliable there).
- [ ] For the paywall items: the RevenueCat objects exist since 2026-12-06 (`launch` is current, Test
      Store products only), so `EXPO_PUBLIC_REVENUECAT_IOS_KEY` in
      `.env.local` set to the Test Store app's `test_` key; without it the paywall only shows its
      no-offering form. (13 AB)
- [ ] For a release (production) build: `eas env:list production` shows both
      `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`. A build without them opens
      every stage and sells nothing; the app can only log "RELEASE BUILD WITHOUT A REVENUECAT KEY" at
      error level at start: look for it in the device log on the first launch. (review 18 M6)
- [ ] For the analysis items: the second migration and the function on the hosted project, the
      Anthropic workspace's spend limit, then the key. (10 AB, blocked list rows 2, 2a)
- [ ] `maestro test maestro/shell-smoke.yaml` passes against the local stack (it passes on the iOS 26.3
      simulator, three runs in three on 2026-12-06; never run on a phone). (06 AB)
- [ ] Watch Metro's log through the pass for "Can't perform a React state update on a component that
      hasn't mounted yet" (seen twice in the first capture, not reproduced since). (runtime)

## The shell and every screen

- [ ] The dev door against the local stack: a guest from each of `first`, `waiting`, `finished`
      lands where the fixture says, and the stage never unmounts when the guest appears. (06 AB)
- [ ] A sheet inside a region, under the camera, on both platforms: VoiceOver and TalkBack stay
      inside it. (06 §11)
- [ ] A region sheet open on Today stays under a paywall raised by a notification tap and closes when
      the camera moves. (06 §11)
- [ ] The full screen's rise, and the keyboard inside `FullScreenFrame`. (06 §11)
- [ ] Android hardware back on every full screen, sheet and region. (06 §11)
- [ ] The morning boundary crossed with the app open; a time-zone change; `fromWall` in a DST gap
      (a time between 01:00 and 02:00 on the change night fires an hour late, not never). (06 §11, 03 §11, arch)
- [ ] A second device made stale catches up after a refused write. (06 §11)
- [ ] Sign out and delete account reload cleanly to Welcome, with nothing of the old user left. (06 §11, 11 §11)
- [ ] A Studio edit to `revision` reaches the running dev app, and the 2 s dev poll is cheap. (04 §12)
- [ ] Every part in dark against the lab's dark stills (the parts gallery's theme switch). (05 §12)

## 1. Onboarding and the quiz

- [ ] Fresh install lands on Welcome; Welcome's ring lands and its glow (blur on Android); the ring's
      top sits near the lab's 70 pt and its outline reads over the glow. (09 §11, fix-a)
- [ ] The loading logo against the splash; the status bar back to dark after Welcome. (09 AB)
- [ ] Setup: the number pad's Done bar and the Setup row above the keyboard; the steppers step,
      hold (350 ms, then every 70) with a first-step haptic. (09 §11, 05 §12, rev program)
- [ ] The years and months stepper is one adjustable element: VoiceOver adjusts it and speaks the
      figure, muted while unset. (ledger 10:45)
- [ ] The quiz's one tap moves on after 350 ms, and the card swap (150 ms) sits right against it;
      the cross-slide's feel. (09 §11, rev program)
- [ ] The Intro's ring and slab geometry round a picked token. (09 AB)
- [ ] The free text: its footer rides the keyboard on both platforms; the lined field's rules stay
      under the text as it grows. (09 §11, 05 §12)
- [ ] VoiceOver and TalkBack: no auto-advance, focus to each heading, the Intro's line announced,
      the analysis announced only when it follows the skeleton. (09 §11, ledger 18:05)
- [ ] Focus on arrival at the program, account and sign-in steps: nothing takes it (known; a
      fallback needs a ref on `IconButton`). A screen-reader activation is dropped for 250 ms after a
      step mounts. (ledger 18:05)
- [ ] iOS Switch Control through the quiz. (09 §11)
- [ ] Android back on every step. (09 §11)
- [ ] Kill the app on each step and reopen: it lands on the same step, answers kept. (09 §11)
- [ ] The other-programs sheet over the HUD in the wizard, its rise, and the swap fade on a pick. (09 AB, rev program)

## 2. Results and the analysis

- [ ] The analysis arriving, timing out (4 s) and coming from the cache on a return. (09 §11)
- [ ] With the key set on the hosted project: the words, and the time with the two added round
      trips against the 4 s limit. (10 §11, 10 AB)
- [ ] The `capped` path (a sixth call in a day) and the `late` path show the fallback. (10 AB)

## 3. Account and sign-in

- [ ] The sign-in code screen renders and takes six digits (it threw on render before the runtime
      fix). (runtime)
- [ ] Apple and Google linked onto a real guest: same user id, `is_anonymous` false, profile kept;
      and each one's identity-already-exists path with a real Apple ID and Google account. (10 §11, 02 §11)
- [ ] Reusing the Apple token for the fallback sign-in. (10 §11)
- [ ] The native Apple button's label and size beside Google's; dimmed and spoken as disabled while
      another request is out. (10 §11, fix-a)
- [ ] The claim link opened on the phone, warm and from a cold start. (10 §11)
- [ ] The sign-in link opened on the phone, and the code typed from a laptop's mail. (10 §11, 02 §11, arch)
- [ ] A link from another device or for another address does nothing (the code screen shows the
      failure line); a `token_hash` link does nothing; a crafted link (no `exp`, the pending address,
      another refresh token) is refused with nothing adopted. (10 AB)
- [ ] iOS one-time-code autofill from Mail into the 32 pt field with its wide tracking, and a pasted
      "123 456". (10 AB)
- [ ] The keyboard footer on iOS over the email keyboard and the number pad, with Reduce Motion; on
      Android edge-to-edge the code screen's footer stays above the keyboard. (10 AB, ledger 20:20)
- [ ] The cross-slide between the form and the code screen, and its Reduce Motion fade. (10 AB)
- [ ] VoiceOver hears the failure notices and the refused email. (10 AB)
- [ ] Android back on the sign-in screens inside the wizard. (10 AB)
- [ ] A claim confirmed on another device while the Apple or Google prompt is open reads as that
      account, not the provider's. (tidy)
- [ ] The remote `otp_length` is 6 once the auth config is pushed. (10 §11)

## 4. Today and Did it

- [ ] The deal from the corner piece: its weight and the landing `tap`; a cold start's fade against a
      tab return's none; no flash when the header remounts for the arrive rise. (07 §11, 07 AB)
- [ ] The ring pulse on the current tile: its look against the lab, its timing against the deal, and
      a touch at about 100 ms on an arrive leaves no ring. (07 AB, rev today)
- [ ] The flip: the back face crisp at rest, no jump as it settles. (fix-a, rev today)
- [ ] Did it, full form: lift, slam, stamp, burst; `press`, `thud`, `success`, `tap` 80 ms apart; the
      navy wash before the slam; the burst sits over the stamp. (07 §11, 07 AB, arch)
- [ ] Did it through the real app against the local stack: the burst plays with no red screen, then
      the Feedback rises (only the gallery was checked after the burst fix). (runtime)
- [ ] The burst's look and frame rate on Android. (07 §11)
- [ ] The jump from the tall action card to the shorter Done card at the slam reads as one object. (07 §11)
- [ ] The hold at the top of the lift on a slow network. (07 §11)
- [ ] The tile lands on the beat's cue (340 full, 240 short) and drops its check. (05 §12, 07 AB)
- [ ] Reduce Motion: the Feedback rises 400 ms after the gate; haptics thinned to `press` and
      `success`. (07 AB, rev today)
- [ ] The score step and the stage moment play once, after the Feedback, and rest whole on a later
      visit; the score strip at 92. (rev today, 07 AB)
- [ ] Done with the tab bar: One more today and Add a note reachable without hunting; the button
      section at the fold on an 844 pt phone with a two-line line. (07 §11, fix-a, rev today)
- [ ] The press catcher covers the region and not the tab bar. (07 AB)
- [ ] The swap's exit to the corner piece, and the swap reasons' haptics. (07 AB, rev today)
- [ ] One more today's contact haptic; a pull after a purchase with the real paywall. (07 AB, rev today)
- [ ] The When sheet's Custom page: stepper, number pad and Done bar. (rev today)
- [ ] The sheets' rise, drag to close and scrim. (rev today)
- [ ] The day rolling over at the morning time while Today is open. (07 §11, 03 §11, arch)
- [ ] The corner piece's colour in dark. (fix-a)

## 5. The program screen

- [ ] The pan to `board` and the back icon together. (08 §11)
- [ ] A done tile's sheet: the note field takes focus and raises the keyboard inside the rising
      sheet, the panel rides it on a small phone, and focus returns to the header after Save. (08 §11, 08 AB)
- [ ] A lapsed subscriber's done tiles in a locked row open their sheet. (08 AB)
- [ ] A free user's lock appears only once the store answers. (08 AB)
- [ ] The current tile stands 4 pt lower than its neighbours, as the lab draws it: worth a second
      opinion. (fix-a)
- [ ] The row colours in sunlight and in dark; the spoken tile labels with VoiceOver and TalkBack. (08 §11)
- [ ] Locked form: the program change fade, and no flash of the footer on the remount. (08 §11, 08 AB)
- [ ] See other programs while Start is in flight; the other-programs sheet with seven or more rows on
      a small phone (the sheet does not scroll). (08 AB)

## 6. Me

- [ ] The spider at 330 in the card on a small phone, drawn on the first arrival only. (11 §11, rev me)
- [ ] The stat tiles: the first two sized to content, "Expression" beside its token on a 390 pt
      phone, " of 5" on the count's baseline; each reads "value, label" once. (fix-b, 11 AB)
- [ ] The clock sheets: stepping, typing a time on the number pad with the Done bar, the field
      committing on leaving it, the sheet rising with the keyboard on a small iPhone and under
      Android's `adjustResize`; a clock typed without a ":" key. (11 §11, rev me, 05 §12)
- [ ] Turn on notifications (the system prompt); Open settings and back updates the tab. (11 §11, rev me)
- [ ] Send the link again: the cross-fade to "Sent to ...", and the mail arriving. (11 §11, rev me)
- [ ] Manage subscription opens the Customer Center. (11 §11)
- [ ] The letter sheet: its header over a themed card, light and dark. (fix-b)
- [ ] Sign out and Delete my account as the red link in both themes. (fix-b)
- [ ] The switch row's TalkBack reading. (11 AB)
- [ ] Delete account, then back at Welcome; on the hosted project the nightly sweep runs (pg_cron). (02 §11)

## 7. Notifications

- [ ] Real delivery at the planned minutes, on both platforms. (12 §12, arch)
- [ ] The evening notification held down, with Did it and Not today. (12 §12)
- [ ] Did it from a killed app reaches the Feedback. (12 §12, 07 §11)
- [ ] Not today with the app backgrounded and with it killed (and whether
      `getLastNotificationResponse` returns the action at the next launch). (12 §12, arch)
- [ ] A cold-start tap on each type, held until the loop is ready; a loop that takes over 10 s drops
      the tap (known). (12 §12, 06 §11, ledger 20:15)
- [ ] The system prompt after "Remind me at"; on Android 13 only after the channel exists. (12 §12, arch)
- [ ] Categories surviving a relaunch; the sound; the banner while the app is open, on Android too. (12 §12)
- [ ] A time-zone change sets every time again. (12 §12)
- [ ] The old build's reminders cleared on the first run. (12 §12)

## 8. The paywall

- [ ] A Test Store, then a sandbox, purchase of the annual and of a one-shot. (13 §12, arch)
- [ ] Restore on a second device; a guest's purchases follow the account when it is linked. (13 §12, 06 §11)
- [ ] Ask to Buy (pending), landing later (no letter opens: known). (13 §12)
- [ ] A lapsed subscriber meeting Upgrade. (13 §12, arch)
- [ ] Offline at launch with a cached customer. (06 §11)
- [ ] The soft offer: the layer's rise and slide back, whether 4 s feels right, and that a scroll, a
      press on the note and the Feedback sheet each hold it off. (13 §12, rev paywall)
- [ ] The store sheet over the soft layer. (13 §12)
- [ ] VoiceOver lands on the headline (after 250 ms) and leaves Today out under the layer. (13 AB)
- [ ] The plan card's figure at large text sizes; the badge's ring and offset on the card's top
      edge; no badge until the offering is known. (13 §12, 13 AB, fix-b)
- [ ] `priceString` in another storefront (EUR) inside the CMS sentences. (13 §12)
- [ ] Android back during a purchase. (13 AB)

## 9. The sealed letter and the end of a run

- [ ] The letter: the note's lean straightening on focus, the keyboard over the card on a small
      phone, the words on the rules (measure the baseline shift on iOS and Android). (14 §11, rev paywall)
- [ ] The seal: the note folding in, the envelope landing, the press with its hit-stop and `thud`,
      the 400 ms guard; the envelope at rest at the screen's middle on both platforms, the fold with
      the keyboard up and with the card scrolled. (14 §11, rev paywall, fix-b)
- [ ] The pressed seal at rest: judge before changing (it arrives pressed). (fix-b)
- [ ] The paper's light values on the night ground in dark mode. (14 §11)
- [ ] The program moment: the four seals and their ticks, the graph stepping, the bonus with
      `triumph`, confetti at 54 pieces on the lowest device. (14 §11, rev paywall)
- [ ] The night ground and light status bar rising over Today from the Feedback, and held from the
      moment into the letter's return. (14 §11, 06 AB)
- [ ] The return and the opening: the envelope at 1.3 and its press target, the seal breaking, the
      flap, the note rising over its longer travel into the stack, the Continue cross-fade, a tap
      skipping it. (14 §11, rev paywall, fix-b)

## 10. The next program

- [ ] The close button is a disc, not a capsule, and the whole screen is in view (fixed in the
      runtime round). (runtime)
- [ ] The entry rise after the pan lands; the card's quick re-deal on a state change or a pick; the
      sheet over the region. (14 AB, rev paywall)
- [ ] An unstalled start reaches Today on the first tap. (tidy)
- [ ] A stalled start (a captive portal): back is held for 10 s, then works; re-enter and let it
      fail (the notice shows); the same and let it succeed (no pan for a user who left). (tidy, 14 AB)
- [ ] "Nothing left that fits" (program 7 in the CMS, strained, programs 2 and 7 done) and "it feels
      better now". (14 AB)

## 11. After the hosted push and each Supabase auth upgrade

- [ ] Run `check:auth`'s two-guest case (guest B's arm must not let guest A's code through, and the refusal must change
      neither guest) against a hosted scratch project, once after the push of migrations `20261206000002` to `4` and after
      every Supabase auth upgrade. The script refuses a hosted `API_URL` on purpose and nothing here points it at one: a
      later auth server that splits the confirmation into two updates would stop the trigger matching, and nothing else
      would say so. (review 19 M9)

---

## Known gaps this checklist does not cover

- A deferred purchase landing with no paywall up opens no letter (blocked list, product row 5).
- Real store products, custom SMTP and the terms and privacy URLs are the owner's
  (`docs/superpowers/handovers/2026-12-05-v1-app-build-blocked.md`).
