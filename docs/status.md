---
name: status
description: What the v1 app build delivered and what is left (blocked rows, hosted steps awaiting the owner, the device pass), then the older history and the phased finish-line plan. Read when asking "is X done?", picking up the next piece of work, or updating progress.
---

# Current Status & Progress

## The v1 app (2026-12-05 to 12-06): merged and deployed, not yet seen on a device

The app was rebuilt from the v1 revision (the Ledge design and the lab's loop). It is on `master`
(merged 2026-12-06) and **the hosted services are on it too**: the Sanity `revision` dataset is
written and its schema deployed, the hosted Supabase project has the v1 schema, auth settings and
the `results-analysis` function, RevenueCat has the paywall's offerings, and the EAS `production`
environment points at all of it. Not pushed to `origin`, not built for the store, not on a phone.
The sections below this one describe the app before the rebuild and are history. Plan and record:
the specs `docs/superpowers/specs/2026-12-05-v1-app-build-00-architecture.md` to
`-14-letter-and-ending.md` (each with an "As built" section), the ledger
`docs/superpowers/handovers/2026-12-05-v1-app-build-ledger.md` (rulings 1 to 44; "Merged and
deployed" says what each hosted step changed and how to undo it), and the blocked list
`docs/superpowers/handovers/2026-12-05-v1-app-build-blocked.md`.

### What the build delivered
- [x] Ground: Expo SDK 57, the v1 tokens, fonts and theme (spec 01).
- [x] Database: the v1 schema in two migrations, and five more for the claim by code (stages, `user_days`, `user_swaps`, the twenty-slot
      order, `stage_complete` at 5, 10, 15 and `program_complete` at 20, the nightly sweep of old
      guests, `delete_account`, the analysis cap); check-ins, extra completions and
      `subscription_expires_at` dropped (spec 02); a claim confirmed only by its own armed session, and
      an ended session reading nothing (rulings 34 and 35), the arm good for thirty seconds. `check:db`: 24 cases.
- [x] Rules: the lab's loop ported to pure functions in `utils/loop/`, with a check beside each (spec 03).
- [x] Content: the app reads `revision`; every line is a CMS field with a generated fallback, read
      through `useCopy()` (spec 04).
- [x] Parts, the shell (one stage, two scenes, the camera, full screens), Today and Did it, the program
      screen, onboarding and the quiz, account and sign-in, Me, notifications, the paywall, the
      sealed letter and the end of a run, the next program (specs 05 to 14). The flows as built are
      `docs/flows.md`.
- [x] The `results-analysis` edge function with its spend cap (spec 10, ledger ruling 18).
- [x] The dev gallery, the dev door and UI capture: every state captured light and dark, 123 of 123
      frames each, on an iOS 26.3 simulator (ledger, 2026-12-06).
- [x] The screen reviews' fixes and the runtime fixes merged on the branch; three checks added for
      the crashes the simulator found (`docs/commands.md`).
- [x] `npm run check` 915 pass (after review 19's two fix rounds), typecheck and lint clean,
      `check:db` 24 cases pass, `check:auth` 5 pass.

### What is left
- [x] **The iOS 27 / Xcode 27 launch blocker** (blocked row 7): cleared 2026-12-06 with
      `expo-build-properties` and `ios.enableSceneSupport`; the build launches and passes the shell
      smoke on the iOS 27.2 and iOS 26.3 simulators. Not yet seen on an iOS 27 phone.
- [x] **The merge and the hosted steps** (blocked row 8), 2026-12-06. `check:content` passes 9500 of
      9500 against the written dataset.
- [ ] **Email sign-in on hosted** (blocked row 4, ledger ruling 40): the code-carrying mail
      templates could not be pushed, because Supabase refuses template changes on a free project
      with the built-in mailer. Custom SMTP (or a paid plan), then `supabase config push`. Until
      then only guest and Google sign-in complete on hosted.
- [ ] **Real store products** (blocked row 3): RevenueCat holds Test Store products only, so a build
      with the App Store key has nothing to sell and shows the paywall's no-offering form.
- [ ] **The device pass:** `docs/release-smoke-checklist.md`. Nothing has been run on a phone;
      `maestro/shell-smoke.yaml` passes on both simulators against the local stack and has never
      run on a device.
- [ ] Owner rows of the blocked list: round 4 replies to Valentin (1), `ANTHROPIC_API_KEY` (2) after a
      spend limit on the Anthropic workspace (2a), the push to `origin` (5), the two-guest claim
      case against hosted (6), the Sanity write token in `origin`'s history (9, revoke it), session
      replay (10), the Apple token on account deletion (11), captcha and rate limits on hosted auth
      (13), the seed never run remotely (14), a filesystem check of the Docker VM's disk (17), a
      hosted Studio, which needs a hostname (18), and the earlier app's 15 users, whose runs the
      migration emptied (19; the dump is in `.backup-pre-monorepo/`).
- [ ] Product decisions with a default built (blocked list, Valentin's rows; put to him on 2026-12-09 at
      `/lab/launch-questions` on the design site, answered by pinned notes): the terms and privacy
      URLs (both point at the site's home page), real quotes, the monthly price, refund wording and
      launch end date, Ask to Buy landing with no paywall up (opens nothing), a letter straight after an
      upgrade purchase at a run's end, the notice that answers go to an AI service (row 8, which holds
      the model key), and the draft words of the claim by code (row 10).
- [ ] Merge `feat/v1-app` to `master`, then restart the local stack from the main checkout
      (`docs/commands.md`).

## Implemented
- [x] Expo Router file-based navigation + provider stack (SQLite / react-query / Auth)
- [x] Supabase Auth (Apple / Google / Email) + `handle_new_user` profile auto-create trigger
- [x] Onboarding wizard — Sanity-driven polymorphic steps, SQLite resume, scoring, spider graph
- [x] Program matching / ranking from quiz dimension scores
- [x] Today screen daily-action loop with optimistic "mark complete" mutation
- [x] Supabase schema: profiles, user_programs, completions, event_queue + RLS + day-advance/event triggers
- [x] Event queue consumer + per-event celebration screens
- [x] Profile screen (dimension spider graph)
- [x] **CMS completeness (2026-09-27):** every user-visible string on a reachable screen has a
      Sanity field (onboarding steps, account creation, paywall store messages, global
      `config.chrome`), `copy.ts` is fallback only, and `check:content` fails on any empty field.
      `progressStyle` moved from `todayPage` to `config` (Appearance group), defaults to **dots**,
      and every progress mark honours it (only the ruler style animates a reveal). Rule: **one figure per screen** — the ruler's numeral; celebrations and Today's done /
      complete copy never restate it (guarded in `check:content`). Studio pins `config`,
      `onboardingFlow` and the three page docs as singletons. UI capture renders every screen
      state from fixtures. Plan: `docs/superpowers/plans/2026-09-27-cms-completeness-and-capture-states.md`.
      **Pending (needs the owner to run):** `studio-gp/scripts/backfill-content.ts` against
      production (pins IDs, seeds fields, creates `paywallPage`, deletes the orphan `brandTheme`),
      then `npx sanity deploy`. Pre-run backup: `.backup-sanity/production-backup-2026-09-27.tar.gz`.

## Not done / partial
- [ ] **Product gaps (2026-11-25):** scores that never move, quiz answers collected and unused (the next program after day 20 and the Curiosity content are done; see the next-program section below). The list, with the features proposed beside it, is `docs/product-gaps.md`. First step is the content import: `docs/superpowers/handovers/2026-11-25-program-content-import.md`. The quiz redesign (six rounds, the sealed note) is built and waiting on the owner actions and the device pass in the onboarding-rounds section below.
- [ ] **Rotate/revoke the leaked Sanity write token** in Sanity project settings (removed from source, but still live and still in local git history)
- [x] ~~Verify the Google iOS client ID~~ — `iosUrlScheme` in `good-partner/app.json` is now the correct reversed form (`com.googleusercontent.apps.5682679949-…`), and the matching `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` is set in `.env.local` (it was unset, so `GoogleSignin.configure()` was receiving `''`). Still unexercised on a device.
- [x] ~~**Remove `ensureDevSession()`**~~ — deleted 2026-07-29 in `56159ca`. It signed in as the seeded `test@goodpartner.local` user whenever `fetchUserProgress()` ran with no session (`__DEV__`-only), which meant you could never see the signed-out app. The seeded user stays in `supabase/seed.sql` for `check:db` and manual poking; nothing signs in automatically any more.
- [ ] **Runtime-verify auth persistence** — sign in → kill the app → confirm still authed. The code is in place but has never been exercised on a device. No longer blocked (see above); it is §2 of `docs/release-smoke-checklist.md`.
- [ ] Paywall / subscriptions — UI-only, no IAP; `subscription_status` never written
- [x] **Sanity content seed (2026-11-25):** all 8 programs and the v4 library of 107 actions are published. Source: `studio-gp/data/library-v4.json` (built from the owner's `action_library_v4 - All Actions.csv` and `program_sequences_3_to_8_v2.md`), written by the idempotent `studio-gp/scripts/import-library-v4.ts` (dry run by default, `APPLY=1` to write). The 99 older actions in no program were deleted, every action `_id` is now `action-<actionId>`, and `livingSituationTags` / `relationshipStateTags` are arrays (schema deployed). Backup before the write: `.backup-sanity/2026-11-25-pre-import.tar.gz`. Only the canonical sequences are imported: the doc's LDR and Drifting variants have nowhere to live yet (`docs/product-gaps.md` B2). `good-partner/data/actions.ndjson`, `programs_1,2.ndjson` and `missing_actions_details.csv` are stale and can be deleted.
- [ ] Programs tab/routes — screens exist but delisted from tabs; **reinstate or remove**. Both were restyled onto the editorial system on 2026-07-30 (and the detail screen's hardcoded intensity-colour table was replaced by `StatusBadge` + `config.badgeStyles`, so a tag no longer renders in two different colours depending on the screen), but nothing can still reach them. Decide before shipping: this is now ~330 lines that no user can see.
- [x] ~~**Dead code:** `matchProgram`~~ — deleted (2026-07-30). `rankPrograms` is the only export and is now covered by `match-program.check.mjs`.
- [~] EAS Build / release config — project linked (`@thoughts-words-actions/good-partner`), `expo-dev-client` installed; first build needs the interactive Apple login below

## Onboarding, Today and board fixes (2026-11-30, `feat/ledge-fixes`): built, not yet seen on a device

Plan: `docs/superpowers/plans/2026-11-27-onboarding-today-board-fixes.md`. Ten tasks; nine fixes, then the docs.

- [x] **Scores after onboarding.** The profile row is refetched when onboarding completes, so Profile shows the scores rather than "Take the quiz".
- [x] **Quiz retake.** Reachable from Today's no-program "Finish the quiz" and Profile's no-scores "Take the quiz"; drops the trial screen; ends on the scores for a player with a program ("Continue" saves them and goes back to where it started, no second pick or commit). The × and Android's back leave it and clear its saved answers (`flows.md` flow 2).
- [x] **Today's button.** On the open day it sits in the content under the card and scrolls with it. The error, no-program and program-complete buttons stay pinned under the scroll area.
- [x] **Bridge to Today is a cut.** No pan, nothing carried. Today arrives fresh: masthead, week track, card, button and Shuffle rise in order and the tab bar rises last, from the fifth block's start (`Motion.table.tabArriveAt`). The first open day that mounts with the arrival spends it, so a later day roll-over is in place.
- [x] **Preview is a plain pan.** The results' program card does not travel or morph into the overview's header.
- [x] **No flash of an incoming step.** The step layer gates an incoming `pan` / `night-in` until the move's clock is reset, and the question card gates its own incoming pose. A pan keeps its scroll views clipped, so a scrolled bridge is cut off at the top row as it pans away.
- [x] **A round's cards slide.** Card 1 slides off to the left and card 2 comes forward from its peek; back, card 1 comes in from the left (`TURN`, 240 ms each way). The tuck is gone.
- [x] **The board's weeks have room.** With theme lines (the board region, the bridge) the weeks sit 24 apart and a line 12 above its row; the celebrations' boards are unchanged.
- [x] **Week sheet.** A kept day is a check alone; only today's card shows its title.
- [x] Offline checks green: `npm run typecheck`, `npm run lint`, `npm run check`.
- [ ] **Device pass.** Not run. The new cases are in `docs/release-smoke-checklist.md` §1, §3a, §4, §4a and §4c; the end-to-end pass and `npm run capture:ui` are also open. The two flash causes (the stale clock, the pan's unclipped scroll) are fixed by construction and were not confirmed on a device.
- Not split here: `onboarding_started` / `onboarding_completed` still fire for a retake. The week sheet's card for today keeps its title at 11 pt in a narrow card.

## Next program and locks (2026-11-26): built, not yet seen on a device

Branch `feat/next-program`, from the plan `docs/superpowers/plans/2026-11-25-next-program-and-locks.md`
(A2, A4, A5, B5 in `docs/product-gaps.md`). Program locks (`minCompletedPrograms`) and the owner's
recommended transitions (`nextPrograms`) are typed fields in Sanity; `programOffer` returns the
eligible, unlocked best match, alternatives and locked programs; results uses it; a partial unique
index (`user_programs_once`) stops re-enrolling in a finished program; Today's finished-program
footer offers "Choose your next program"; the `next` region ("Your next program") is the choice. Built and checked offline
(`npm run check`, typecheck, lint; `check:db` against the local stack). **Sanity writes applied to
production** (backups in `.backup-sanity/`):

- the schema deploys: the lock and transition fields, the new copy fields, and the fix wave's
  corrected `nextPrograms` description;
- the locks and transitions import (`minCompletedPrograms`, `nextPrograms` on all 8 programs);
- the results-step copy backfill (`resultsStep.programSubtitleOne`, `programSubtitleNone`);
- the Today page copy backfill (`todayPage.nextProgram`, `programCompleteState.cta`).

Open:

- **Pending deploy: the `user_programs_once` migration is not pushed to production.** Before
  `supabase db push`, run this against production; it must return no rows, or the plain
  `create unique index` fails (see M1 in the final review):
  `select user_id, program_id, count(*) from public.user_programs where status <> 'abandoned' group by 1,2 having count(*) > 1;`
  The app and the index can ship in either order: without the index the app only lacks the guard.

- **Device pass not run:** `docs/release-smoke-checklist.md` §4b. Motion and the tab bar hiding on
  `next` are unseen on hardware.
- **The next-program lab stays** until the region ships; delete it, and move its shipped screens
  into `docs/design/ledge/screens-v2.js`, after the device pass.
- **Known gap:** `check:content` fails on `todayPage.finaleBookCaption is empty`. It is from Ledge v2
  (the new copy field below), not this branch.
- **Known gap:** minor polish items from code review are pending; see the branch's final review,
  `docs/superpowers/reviews/2026-11-26-next-program-final-review.md`. Its I1, I2, M2–M4, M6, M7
  and M9 are fixed in the branch's `fix(…)` commits. Deferred from it: M1's code, M5, M8, M10 and
  its "can wait" list.
- **Open questions for the owner** (the plan's defaults are built): what "available from program 1"
  means, the transitions out of 6, 7 and 8, strained users who match at score 0 (needs content), and
  what to offer after program 2 when still strained.

## Onboarding arrivals: no deck before the program (2026-11-26): built, not yet seen on a device

Branch `feat/onboarding-arrivals`. Lab (the design, playable): `docs/design/ledge/onboarding-arrivals-lab.html`. Flow sheet: `docs/design/ledge/feel/flows/onboarding.md` §3, 4.4.9, 4.5, 4.6, 4.7.

- [x] **Rise.** No deck on the preamble, the quiz, the note or the scores. A card rises into place from below as the one before lifts away (`Motion.table.rise`, `risePose`); back, the live card sinks and the one before comes back down. A round's end settles in about 380 ms (was 610). The check-in keeps its own deck and the old moves.
- [x] **The slide.** Inside a round, card 1 slides off to the left, turning a little, while card 2 comes forward from its peek (`turnPose`, 240); back, card 1 comes in from the left over card 2 (240). Card 2 has no card behind it.
- [x] **The park.** The sealed envelope flies up to the top-right corner at full size, on its side, and waits there (`CornerEnvelope`) until the program's deck lands on it.
- [x] **The deck's debut.** On results.program the card backs slide out from under the navy card (`Motion.table.debut`). Preview pans to the overview, whose header is the same card on its deck; the overview's footer shelves the card into the corner like "Choose this program" (`useShelve`).
- [x] Offline checks green: `npm run typecheck`, `npm run lint`, `npm run check`; `npx expo export --platform ios` bundles.
- [ ] **Device pass.** Rise and the slide at speed; the envelope fully hidden by the landed deck (on its side, nudged 5 up the deck's axis); the pan from results.program to the overview; VoiceOver on the overview header; Reduce Motion.
- [ ] **Overlaps `feat/program-pick-nav`** (uncommitted in its worktree): both touch `results-step.tsx`, `wizard.tsx` and the shelve. Merge one, then rebase the other.

## Onboarding rounds and the sealed note (2026-11-26): built, not yet seen on a device

Branch `feat/onboarding-rounds`. Spec: `docs/superpowers/specs/2026-11-25-onboarding-rounds-and-note-design.md`. Plan: `docs/superpowers/plans/2026-11-25-onboarding-rounds-and-note.md`. Flow sheet: `docs/design/ledge/feel/flows/onboarding.md` 4.4.9 to 4.5 and `celebrations-profile.md` 3.2.1. Closes `docs/product-gaps.md` C1 and D5.

### What was built

- [x] **Six rounds.** The quiz's scored middle is one round per dimension (config order): a plate (token, name, one-line summary) over a hand of two cards, the second peeking behind the first with two pips. Card 1 to 2 is a turn (no flight); a round's end flies the plate's token into the tray (380 ms for rounds 1 and 6, 280 for 2 to 5; input rule: a touch snaps, and past halfway it also selects). Back across a round's end takes the token home in 250 ms.
- [x] **The tray replaced the progress bar.** A pill of six sockets beside the back icon, on screen from the first relationship card to the last quiz step; it never shows a score. `QuizBar`, `ProgressCtx`, `progress-spring` and `Motion.table.barLeave` are gone, and `quizStep.showProgressBar` is no longer read.
- [x] **The note.** The open-text question is an optional note on lined card stock: "Skip" while empty, "Seal it" once written, a 160-character limit with a counter from 130. Sealing folds it into an envelope; the disc presses in and stays down. Stored in `profiles.onboarding_note`, `onboarding_note_at` and `onboarding_note_opened_at` (migration `20261125000001_onboarding_note.sql`, written on both the account-step path and the bridge commit).
- [x] **Results exchange.** The envelope trades into the deck, then the tray's tokens fly into the score rows and each bar starts as its token lands. Results settles at about 1900 ms (a recorded exception, `feel-profile.md` section 4).
- [x] **The finale.** On the first completed program, with a note, the sealed envelope slides out from behind the book; only a press opens it (the note card rises over the heading and `onboarding_note_opened_at` is set). Never in a notification, share image, analytics payload or log.
- [x] **Content tooling.** `studio-gp/scripts/author-rounds.ts` re-authors the flow (dry run by default); `check:content` has the round rules and the six dimension summaries.
- [x] **Gallery.** `quiz-round-1`, `quiz-round-2`, `quiz-note`, `quiz-note-sealed` (the last mounts the note sealed via a capture prop), and the tray and finale-with-note scenarios. The round scenarios build themselves from the flow's scored questions when the flow has no round steps yet, so they work before and after the re-author.
- [x] **Docs and DS.** Flow sheet, feel profile (the intensity ladder rows and the results-settle exception), effects catalogue (`tray-token-land`), `screens-v2.js` and `ledge.css` carry the tray, plate, hand, note card and envelope; the onboarding lab page is deleted.
- [x] Offline checks green at the end of the branch: `npm run typecheck`, `npm run lint`, `npm run check` (from `good-partner/`).

### Owner actions

- [ ] **Run the Sanity re-author.** From the repo root:
      `cd studio-gp && npx sanity exec scripts/author-rounds.ts --with-user-token -- --write`, then
      `cd ../good-partner && npm run check:content`. Confirm that `-- --write` reaches the script: if the flag is swallowed it falls back to a safe dry run and prints the diff without writing, so a dry-run diff means it did not write. Publish or discard any drafts of `onboardingFlow` and `config` first (the script refuses to run while drafts exist). The write changes the flow's shape for every client and gives old saved resume cursors new `_key`s (the quiz restarts, answers kept), so run it when the pre-rounds client is not in production use. Until it runs, `check:content` fails and the live flow is still the old 17 cards.
- [ ] **Apply the migration to local Supabase and run `npm run check:db`** (`supabase db reset`, or `supabase migration up`; then `cd good-partner && npm run check:db`). It was verified only in a rolled-back transaction, never against a reset stack. Pushing it to a remote project (`supabase db push`) needs the owner's go-ahead.
- [ ] **Regenerate `database.ts` to a temp file and diff.** The three `onboarding_note*` columns were hand-applied to `good-partner/src/utils/supabase/types/database.ts`. Generate to a temp file after the migration is applied, diff, and hand-apply any difference (generation widens check-constrained columns to `string`, so do not copy it over).
- [ ] **Run `npm run check:all`** (needs network and local Supabase with the migration applied). It was not run on this branch: `check:content` fails until the re-author is written, and `check:db` until the migration is applied.
- [ ] **Product question: is the note optional?** It was built optional (plan Decision 1: "Skip" is a way on, never an error). If it should be required, the footer, the validation and the finale's "no note" case change.
- [ ] **Decide the finale's font-scale question** (spec section 11): at font scale 1.15 on 360 dp the note card sits under the book and the heading, body and board are pushed below the fold (an estimate: s about 0.914, area about 265, a 6-line card about 250). Record whether the book must shrink when a note is shown.
- [ ] **Decide whether "done by 250" (spec acceptance 4) means the whole back move.** If so, a round-crossing back needs its own shorter undraw (plan Decision 8 read it as the round's extras only: the token and the plate, with the hand's undraw and the unthrow staying on the shipped deck timing).

### Device checklist (not run: needs a phone or emulator)

Run at quarter speed with the `t` readout where a time is named. Times are ms from the move's start. Gallery scenarios are in the UI gallery (`scripts/motion/emu.sh`, or the dev "UI" chip).

**Tray and rounds**

- [ ] The relationship cards and the preamble show six empty sockets, no ring, and nothing focusable with TalkBack.
- [ ] Round 1 card 1 shows the ring on socket 1 (it fades in at once for round 1; for later rounds the next socket's ring fades in after about 240).
- [ ] Round 1 card 2 pick: the token is in its socket by 380 with a visible pop. Rounds 2 to 5 by 280 with a barely visible one. Round 6 by 380 with a visible pop. No haptic past the pick's `select`. If the pop is wrong, tune the spring, not the number.
- [ ] Card 1 pick: card 2 is flat and live by 240, nothing is drawn from the deck.
- [ ] A touch on an option of the incoming card before 120 into a turn only snaps it; from 120 it snaps and selects. The same at 385 into a draw.
- [ ] Touch off any option during a draw before 385 (a snap only), then pick an option with no touch-down of its own (Switch Control, or a TalkBack double-tap): it selects on the first activation. A touch on an option before 385 still only snaps it.
- [ ] Round 4 card 1, then Back: token 3 fades back to the plate and the ring moves to socket 3 by 250, nothing flies; the hand's undraw and the unthrow (380) follow the shipped deck back. Back from round *n* card 1 brings round *n* - 1 card 2 up on the shipped 380 ms unthrow.
- [ ] Forward off a round's last card: the card throws in 200.
- [ ] A touch during a round-end flight: the token is in its socket at once with no second pop. Back during the flight: the socket is empty and the plate's token is visible. Going forward again fills that socket normally.
- [ ] A slide back (card 2, then Back): card 1 comes in from the left over card 2, which goes back to its peek, with no visible pop between card 2's face and the blank peek. After a round end the old plate's token does not reappear after landing.
- [ ] A relaunch on round 4 card 2 (kill the app there): three filled sockets, the ring on socket 4, no pop, card 2 in front, focus on card 2.
- [ ] 360 x 780 at font scale 1.15: every round's card 1 shows the full plate with no scroll. At 375 x 667 (`adb shell wm size 750x1334; wm density 320`): a one-line plate from the first frame.
- [ ] TalkBack: no auto-advance; the tray is silent until round 1, then reads "{done} of 6 rounds done"; the plate is announced with "{previous} done"; the peek is never focusable.
- [ ] Reduce Motion: tokens appear in their sockets with a 100 ms fade; the turn is a 100 ms cross-fade; card moves are 100 ms fades.
- [ ] Every card move (draw, throw, turn, unturn) runs with no "Tried to synchronously call a Remote Function" red screen in a dev build.
- [ ] The footer and the top row look and lay out as before the tray.
- [ ] Primitives gallery "Tray" section: the four static states draw correctly in light and dark; in the live row, "Next round" fades the ring in after about 240 (round 1 at once) and "Back a round" fades the token out while the ring returns at once.

**Note and seal**

- [ ] Empty field, then "Skip": results with no envelope. Spaces only still reads "Skip".
- [ ] "Seal it": the footer reads "See what we found" and is live on that frame; pressing it at `t` 100 goes straight on.
- [ ] The seal: the card folds, the flap shuts with a 2 dp dip, the disc holds still 150, presses in and stays, the envelope dips 3 dp and turns to -6. No haptic anywhere in it. The flap opens and shuts about its hinge. The contact dip is a hard 3 dp step at 600; if it looks harsh, ease it in over a frame (`Motion.note.seal`).
- [ ] 160 characters stop input; the counter shows from 130.
- [ ] Skip, and Back from the note to the blind spot (with the counter showing, over 130 characters): the question heading and the counter fade and drift 12 left by 150, leaving with the card; nothing of the note draws over the incoming scores card or the blind-spot card coming back. Under Reduce Motion the note is cut as before.- [ ] Keyboard open at 360 x 780 at 1.15 and at 375 x 667: the caret line, the counter and the footer are above the keyboard, on iOS and Android (Android edge-to-edge included). After `scrollToEnd` the card's top line is still in view, with no overshoot. The words sit on the rules on both.
- [ ] No caret glitch on Android during the 150 ms straighten; the label cross-fade looks right.
- [ ] Kill on the sealed screen, then relaunch: the note comes back in the writing state with the text.
- [ ] The number and text quiz fields are unchanged at 375 x 667: the footer stays under the keyboard as before, and the focused field is scrolled into view.
- [ ] After a finished quiz with a sealed note, `profiles.onboarding_note` and `onboarding_note_at` are written once, through both the account-step path and the bridge commit; a skipped note leaves nulls.

**Results exchange**

- [ ] The envelope reaches the deck and is gone by 360; the deck gives at 360.
- [ ] Token *i* leaves its socket at 450 + 60 *i*, and its bar starts as it lands (870 + 60 *i*). The empty tray is gone by about 1010.
- [ ] A touch during the tokens' flight lands them and the bars at once. A touch before 450 puts the tokens in their rows at once with the tray empty, and no token shows in both a socket and its row for a frame (step through the frames at quarter speed). The deck's give is not cut short when the move ends.
- [ ] Skip: no envelope, no give, and the tokens still travel.
- [ ] Reduce Motion: the envelope fades, the tokens appear in their rows.
- [ ] The scores step's leaving tray is not focusable with TalkBack, and the pill still holds six tokens and fades and lifts away about 750 ms in.
- [ ] Then the scores-to-program pan still carries the program card's tokens with the rim, and the program card still shelves into the deck.

**Finale** (gallery `celebration.program-note-live`, and `celebration.program-note` at rest)

- [ ] The envelope arrives at `fin` + 540 and the CTA is live at `fin` + 440. Nothing opens the envelope but a press; a press during its slide (3000 to 3320) only snaps it, and from 3320 a press opens it. It does not bob or pulse. A press on its top edge, under the area, opens it.
- [ ] On a press on the envelope: the disc presses (`tap` haptic) and breaks, the flap opens, and the note card is out and at rest by `O` + 660 (`O` is the press); focus moves to the card.
- [ ] The envelope visibly slides out from behind the book (z-order on Android). After opening, the card rises over the heading, not under it.
- [ ] Opening sets `onboarding_note_opened_at`: the gallery never writes, so check the row in local Supabase on a real finale, with a signed-in local account that has a note and completes its first program.
- [ ] `celebration.program-note-slow` (a 4 s delay): the finale plays as shipped, with no envelope and no reflow.
- [ ] Book style, tile gather, with and without a note (`celebration.program-live` and `celebration.program-note-live`, on Fabric): each row of board tiles flies up and lands on the book's spine at tick0 to tick3, drawn over the book, and looks the same in both. They do not vanish at the book's lower edge.
- [ ] A touch skip at any point leaves the envelope at rest and sealed with the CTA live; Reduce Motion fades the envelope in, then the press and a 100 ms cross-fade to the card.
- [ ] VoiceOver and TalkBack: the envelope reads "Open your note, button" only once it has arrived; after opening, focus lands on the card and reads the overline and the note. Dark mode: the card is white with navy text.

## Bridge board (2026-11-26, `feat/bridge-board`): built, not yet seen on a device

Plan: `docs/superpowers/plans/2026-11-26-bridge-board.md`. The commit screen ("Your first action")
drops the deck's count, the "Week 1 of 4" caption and the inert Board chip, and draws the board
(each week's theme over its five tiles, weeks ahead plain) under the "Why this one" card. Today's
deck loses its count too; its week caption and Board piece stay. Nothing is carried from the bridge to
Today: the hand-off is a cut and Today arrives fresh.

Five CMS fields are deleted from schema and code: `bridgeStep.weekCaption`, `bridgeStep.deckLabel`,
`bridgeStep.deckA11yLabel`, `todayPage.deckLabel`, `todayPage.deckA11yLabel`.

**Owner actions, in order:**
1. Ship the app build and deploy the Studio schema (`npx sanity deploy`, then
   `npx sanity schema deploy`).
2. Then unset the stored values, or Studio flags "unknown field" on those documents: on
   `todayPage` (draft and published) unset `deckLabel`, `deckA11yLabel`; on the onboarding flow's
   `bridgeStep` member unset `weekCaption`, `deckLabel`, `deckA11yLabel`.

**Device checklist:** onboarding → bridge: the card deals from the deck (no count under it), the
board rises last and scrolls into view, the card flips. Start day 1 → a cut to Today, whose masthead,
track, card and button rise in order, with "Week 1 · {theme}" and the Board piece under the track.
Today: no count under the deck, the deal still draws from it, VoiceOver skips the deck. Light and
dark, Reduce Motion on.

## Android baseline (2026-11-24, before any Ledge v2 styling)

`npx expo run:android` on the `Pixel_8_Pro` AVD (JDK 17, Gradle 9.3.1): the native build succeeds
(~4.5 min cold), installs, and the dev client bundles and boots. What did and did not work:

- **Boots to welcome only on a clean install.** The emulator had Android Auto Backup data from a
  June install, so the first launch resumed an old onboarding session at `program-overview` with an
  empty body. `adb shell pm clear com.goodpartner.app` fixed it; after that: welcome renders.
  Capture runs should start from a cleared app, or the Maestro flow still works but Today/Profile
  show restored state.
- **`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is not in `.env.local`** (it is in `.env.example`). Google
  sign-in on Android will fail with `DEVELOPER_ERROR` until the owner supplies it. Not exercised.
- **RevenueCat logs an error-level line on launch** (`Called logOut but the current user is
  anonymous`), which surfaces as a LogBox snackbar over the bottom CTA of every screen on both
  platforms in dev. Harmless, but it covers the primary button in screenshots.
- **The dev client's floating "Tools" gear button** sits under the top-right on every screen (iOS and
  Android) and appears in captures. Toggle it off in the dev menu before a clean capture pass.
- **The dev-menu first-run sheet** appears once per install and must be dismissed (Continue, then X).
- **Capture:** `./scripts/capture-ui.sh --platform android` ran end to end (Maestro, shared flow,
  no selector changes needed) and wrote 35 light + 33 dark frames to
  `docs/design/screenshots/android/`. `dark-25-celebration.program-ruler` is missing: the two
  program celebrations took 3-4 minutes each on the emulator and the ruler frame was not written.
  Re-run to fill the gap.
- **iOS capture** re-run on the iPhone 17 Pro simulator: 35 light + 34 dark frames, replacing the stale
  17-frame set. A cold iOS relaunch takes 30-45 s to load the bundle, so the flow's first wait was
  raised from 25 s to 60 s.
- **Not verified on Android:** Sign in with Apple (iOS-only by design), Google sign-in, push
  notifications, auth persistence, RevenueCat purchase flow.

## Ledge v2 — Phase 4, the Table (2026-11-24): built, not yet seen on a device

Tasks 19–26 of `docs/superpowers/plans/2026-11-23-ledge-style-port.md` are committed on
`feat/ledge-v2` (`765363b` … `4a07994`). Lint, typecheck and `npm run check` are clean (224/0). **No
motion has been run on hardware**: the emulator was unusable under host load. Open:

- **Checkpoint C (the spike)**: the five probes are in the dev gallery (UI → Spike), not deleted;
  results table in the spec above §16 is empty. Tasks 20–26 were built "as specified" meanwhile.
- **Checkpoint D (tuning)**: every `Motion` value is a starting value. Fallback switches, one constant
  each: `Motion.flip.style` (`"fade"`), `Motion.week.style` (`"drop"`), `Motion.program.style`
  (`"emblem"`), `Motion.program.confetti.count` (27), `WELCOME_GLOW` in `table/welcome-field.tsx`.
- **New copy field** `todayPage.finaleBookCaption`: `check:content` fails until the Studio deploy + backfill.
- **Tab bar fix** (`7a2c5a1`, the second tab drew as a square on Android): unverified on device.
- Task 27 (Android back, screen readers, targets, device floor) and Task 28 (docs, builds) remain.
- **Device pass under way (2026-11-24, uncommitted):** motion compared frame-by-frame with the DS on
  the owner's phone; fixes, open items and the comparison tooling are in
  `docs/superpowers/handovers/2026-11-24-ledge-v2-motion-parity.md`.

**Known asymmetry (by design, flagged not fixed):** the `process_action_completion_events` trigger emits *only* `program_complete` on the final day — no `action_complete` for the last action, and no 4th `week_complete`. Every other day emits `action_complete` (plus `week_complete` on multiples of 5). If the last day should also celebrate the action, change the `if new.day_number >= v_total_days` branch in the migration.

## Inner app extensions (2026-11-26, `feat/inner-app`): built, not yet seen on a device

Plan `docs/superpowers/plans/2026-11-25-inner-app-extensions.md`, spec
`docs/superpowers/specs/2026-11-25-inner-app-extensions-design.md`, built on top of Ledge v2 Phase 4
(`4161710` … task 15). Lint and typecheck at zero, `npm run check` 358/0, `studio-gp` typechecks and
`npx sanity schema validate` passes (0 errors, 0 warnings). Closes product-gaps A1, B3, C2, C3, D1, D2
and partly B2 and B4 (`docs/product-gaps.md`).

**Shipped**
- **Card tags and sources:** minutes, moment and effort on the card's front (`ActionTags`); "From {source}" on the back and the full citations in the kept-day sheet.
- **Done state:** a text button "Add a line" (140 characters, `note` on the completion row, local draft, masked in session replay); tomorrow's card face down; the side deck ("Draw an extra", up to three a day, `user_extra_completions`, never counted); a check-in offer on days 5, 10 and 15. The done arrival runs on one clock from T0 (`flows/today.md` §3.3c).
- **The board as a place:** a Board piece in the masthead pans (`camera.tabPan`) to a region with each week's theme, future weeks previewed in a sheet, and the diary (the old "Kept so far" list, now off Today).
- **Weekly check-in:** two cards, scored like day 1 with the blind-spot penalty, stored in `user_check_ins`, always compared with day 1; week 4's offer after the finale on Today and Profile; a skipped week waits on the board.
- **Profile:** years together, "How it's felt" (from five reflections), the blind-spot section, and the day-1 polygon as a dashed ghost once a check-in exists.
- **Swaps:** `assignSwaps` at enrolment writes `user_programs.swaps` for days a long-distance or living-apart couple cannot do. Program 1 still has 7 and 5 days with no sibling (content). Retake does not re-assign (follow-up).
- **Content tooling:** `check:content` asserts week `focusDimension` / `outcome` and action `sources`, and prints the swap coverage table. Studio: every new copy field is on `todayPage` / `profilePage` with a description, grouped (Card Tags, Card Back, Tomorrow Card, Side Deck, The Board, Weekly Check-In, The Line; Profile: How It's Felt, Blind Spot). **Not deployed.**

**Not applied / not done**
- **Migration `supabase/migrations/20261126000001_inner_app.sql` is not applied** to any stack (`note`, `swaps`, `user_extra_completions`, `user_check_ins`, `relationship_age_months`, the freeze trigger's new message). It was validated inside a rolled-back transaction only; `check:db` was not run. Apply with `supabase migration up` (local; never `db reset` from the worktree, the stack is shared) or `supabase db push`.
- **Studio schema not deployed** (`npx sanity schema deploy`) and no new copy has been written to the dataset; the app runs on `copy.ts` fallbacks until then.
- **Pre-existing `check:content` failure:** `todayPage.finaleBookCaption` is empty in Sanity (the Phase 4 field above never got its Studio deploy and backfill). The only failure in 673 checks; the content owner fills it.
- The finale's baseline-to-now spider morph and `profile-arrival`'s stagger are not built (catalogue notes).
- Deferred minors per task, and every ruling made during the build, are in `docs/superpowers/handovers/2026-11-26-inner-app-build-ledger.md`.

**Unverified on a device (all of it; nothing here has run on hardware)**
- Today's arrival from onboarding (a cut; the blocks rising in order, the tab bar last) with the Board piece in the track, and the Board piece staying visible but inert for about 1.6 s during the cascade.
- The done arrival: blocks at 600 + 80·i, the kept card at rest on days 5, 10 and 15 while the camera is away, the paywall-dismissed T0; the board's masthead growth on S5 (36 dp), content scrolling behind the status bar and back icon on the board.
- The line sheet: keyboard avoidance on Android and the iOS safe-area gap; VoiceOver and TalkBack reading the line inside the masked view.
- The side deck's draw, put back and not today (the draw flight, the ~96 dp block), and the extra's save.
- The check-in: hand deal and throw, the result row's grow and snap, the tab bar hiding during it, Reduce Motion cuts, no focus move to a newly dealt card for screen readers.
- Profile's ghost polygon timing (visible about 0.4 s before the rings fade in) and the long "+n" sources hint when the first citation is long.

---

---

# Finish Line Plan

Sequential milestones to get to a shippable build. Check items off as completed.

## Phase 1 — Foundation Fixes ✅ complete (2026-07-27)
Broken dependencies, security, outdated config, type errors.

Typecheck and lint both exit 0. Two items carry over into "Not done / partial" above because
they need action outside the codebase: **rotating the Sanity token** and **verifying the
Google iOS client ID**.

- [x] **SECURITY:** Token removed from `good-partner/src/utils/sanity/client.ts`; client now reads `EXPO_PUBLIC_SANITY_*` env vars and uses `useCdn` with `perspective: 'published'`.
      **⚠️ STILL REQUIRED: rotate/revoke the old `sk…` token in Sanity project settings.** It remains in local git history (introduced in `bee46bd`, removed in `49e0e84`); a history scrub was consciously declined — the repo has no remote, so revoking makes the copy inert.
- [x] **Auth persistence:** Supabase client configured with AsyncStorage (`persistSession`, `autoRefreshToken`, `detectSessionInUrl` web-only) plus an `AppState` listener driving `startAutoRefresh`/`stopAutoRefresh`. *Not yet runtime-verified (sign-in → kill app → still authed).*
- [x] **Typecheck clean:** `"typecheck": "tsc --noEmit"` added; `npx tsc --noEmit` exits 0.
- [x] **Lint clean:** `npx expo lint` exits 0 (was 63 problems). Dev-only `console.log`s removed.
- [x] **Config placeholders:** `iosUrlScheme` set in `good-partner/app.json`. **⚠️ Verify the value** — it is currently `com.pearprogramming.wingmanapp`, which is a bundle-id shape, not the `com.googleusercontent.apps.<id>` reversed client ID this plugin expects.
- [x] **Studio schema:** `scoreBands` added to `appConfig` dimensions and deployed via `npx sanity schema deploy`.
- [x] **Taxonomy fix:** Standardised on Supabase's `thriving/drifting/strained`. Sanity `action.relationshipStateTag` options and the app's `Action` type updated; all 104 existing actions are tagged `all`, so no content migration was needed.
- [x] **DB types sync:** Verified against `supabase gen types typescript --local` (run against the live local stack) and the migration — all 4 tables, columns, nullability and optionality match. `database.ts` stays hand-written deliberately: generation widens check-constrained columns to `string` and `dimension_scores` to `Json`, losing the unions the app relies on. Added the FK `Relationships` metadata that was missing.
- [x] **Orphan cleanup:** All listed experiments and `data/programs_full(old).ndjson` deleted; nothing referenced them.
- [x] **Tech-debt note:** Decided — migrate to `@tanstack/react-query` right after Phase 1. Rationale + migration checklist in `good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md`. **Since done:** v5 is installed and every hook uses it; no `react-query` imports remain.

## Phase 2 — Core Data Flows
Hook Sanity GROQ queries and Supabase mutations fully into the screens with real content.

Loop-first pass (2026-07-27): P1–P2 content + ranking + completion gate + SQL/trigger loop verified.
The Programs tab decision remains deferred. (Programs 3–8 were imported 2026-11-25.)

Audit + smoke test (2026-07-27) — both halves of the loop verified end to end:
- **DB** (`supabase/loop_smoke_test.sql`): signup trigger → enroll → 20 completions. Asserts profile auto-create, the one-active-program index, duplicate-day rejection, `current_day` advance, 19 `action_complete` + 3 `week_complete` + 1 `program_complete`, status flip to `completed`, and the post-completion no-op. RLS: a second user sees 0 rows on all four tables, cannot forge a completion, cannot acknowledge someone else's events.
- **Content** (live Sanity): P1/P2 are both 4 weeks × 5 days = 20, every week-referenced action id resolves to a real doc after the `action-` strip, day-1 actions have title + description, and no `relationshipStateTag` still carries a legacy `healthy`/`tension`/`crisis` value. 140 action docs; `config`, `todayPage`, `profilePage`, `onboardingFlow` all published.

- [ ] **Programs surface decision:** Reinstate the Programs `NativeTabs.Trigger` in `app-tabs.tsx`, or delete `app/programs/*` if intentionally cut. *(Deferred — tab stays delisted.)*
- [x] **Seed Sanity content (P1–P2):** Live programs 1–2 have machine `eligibilityCriteria` (`thriving`/`drifting`/`strained`), full 4×5 week action lists, and referenced actions resolve after `action-` strip; P1–P2 action tags remapped off `healthy`/`tension`/`crisis`. Schema options constrained + deployed. *(Programs 3–8, Curiosity coverage and the catalog cleanup followed on 2026-11-25; see the content seed item above.)*
- [x] **GROQ typing pass (loop surfaces):** Programs + actions queries/types match Today/results; `Program.eligibilityCriteria` typed as relationship-state union; `rankPrograms` prefers eligible programs by state.
- [x] **End-to-end loop:** Verified against real Sanity P1–P2 IDs + local Supabase: enroll → day-1 completion → `action_complete`; day 5 → `week_complete`; day 20 → `program_complete` + status `completed`. Fresh-user profile scores + enrollment path exercised in SQL. *(Device UI walkthrough of Wizard → celebration overlay still worth a quick manual pass.)*
- [x] **Harden completion gate:** `AppShell` sets local `onboardingDone` from Wizard `onComplete` so tabs appear without relying solely on profile refetch.
- [x] **State coverage:** Audited Today, Profile, Programs, onboarding steps and the event overlay (2026-07-27). Fixed:
      - **`event-queue-consumer.tsx` — the loop was broken on every 5th day.** It kept a `currentIndex` *and* filtered acknowledged events out of the list, so dismissing advanced both: with 2 events (days 5/10/15 enqueue `action_complete` + `week_complete`) the index went 0→1 while the list shrank 2→1, hit `currentIndex >= events.length`, and rendered `null` inside Today's opaque `absolute inset-0` overlay — blank screen, no exit, `onComplete` never fired. The cursor is gone; the head of the filtered list is always next. An empty queue now calls `onComplete` instead of rendering nothing into that overlay, and a fetch error gets a way out.
      - **Today:** removed two stray `console.log`s; `Day {dayInWeek} of {totalActions}` printed "Day 1 of 20" on day 6 (added `dayNumber` to `CurrentDayInfo`); a failed progress/programs fetch showed "No active program — complete onboarding", pushing users back through the wizard on a network blip — now a distinct error + retry.
      - **Profile:** the error path was a bare `<ThemedText>` with no `Screen` wrapper (rendered under the status bar); no loading state for config/scores; null `dimension_scores` collapsed the spider graph to a dot with no explanation.
      Left alone: onboarding steps already cover loading/error via `ScreenShell`; the paywall's silent-empty-on-RevenueCat-failure is the documented degraded path.
- [x] **Profile validation:** Profile reads `profiles.dimension_scores` into `SpiderGraph`; seed + fresh-user rows carry real score maps for that path.

## Phase 3 — Polish & Deployment
Build config, environment, and store readiness.

- [x] **Env management:** (2026-07-28) No code change needed — every key was already read from `process.env.EXPO_PUBLIC_*`, which is exactly what EAS injects, so there was nothing to "move". What was actually missing:
      - **`good-partner/.env.example`** — the documented list of required vars (committed; `.env.local` stays gitignored and is *never* uploaded to an EAS build).
      - **`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` was undocumented and unset**, so `GoogleSignin.configure()` in `app/_layout.tsx` was getting `''` — iOS Google sign-in could not have worked regardless of the scheme. Added to `.env.local`, derived from `iosUrlScheme` in `app.json` (which is now the correct `com.googleusercontent.apps.…` reversed form, so the Phase-1 ⚠️ on that is resolved).
      - **No secret is bundled — verified, not assumed.** `npx expo export --platform ios` + `strings` over the Hermes bundle: the only inlined values are the Supabase URL, `sb_publishable_…` anon key, Sanity project id `vc59pevj`, and the Google client ID. No `service_role`, no JWT, no Sanity `sk…` token. All four are publishable by design (RLS on every table; Sanity read-only). Re-run that export+grep after adding any new var.
      - **EAS secrets are not needed** and would be wrong here: `EXPO_PUBLIC_*` is inlined into the JS bundle by definition, so nothing marked secret can live there. Push the values as plain EAS env vars per environment: `eas env:push development --path .env.local` (likewise `preview` / `production` once those Supabase/Sanity/RevenueCat values exist).
- [~] **Paywall:** RevenueCat (`react-native-purchases` + `react-native-purchases-ui` 10.4.4). Config lives in `src/utils/revenuecat.ts` (`configureRevenueCat()` — key select, `__DEV__` debug logging, and a `CustomerInfoUpdateListener` that mirrors renewals/expiries into Supabase); RC app user ID tied to the Supabase user in `auth-context.tsx`; offering/customer-info/purchase/restore via `hooks/use-subscription.ts`; `utils/supabase/api/subscription.ts` writes `subscription_status` / `subscription_expires_at`.
      **The free first week (2026-08-05)** moved every sale out of onboarding. `paywall-step.tsx` is now the *trial* step — timeline, features, one CTA that only advances; its Sanity type keeps the name `paywallStep` so existing flow documents still resolve. The purchase screen is `components/paywall/paywall-screen.tsx`, driven by the new **`paywallPage`** singleton (`useRevenueCatPaywall` presents the RevenueCat dashboard paywall; otherwise the authored package list, merged with the live offering by `utils/paywall/merge-packages.ts`). Access is decided by `utils/paywall/access.ts` + `hooks/use-access.ts`.
      **No migration was needed** — `profiles.created_at` and the `subscription_status` check constraint already carried everything; the clock the app actually reads is `auth.users.created_at` off the session, which costs no query. `syncSubscription` now writes `trial` (with `subscription_expires_at` set to the free week's end) instead of `free` for a user inside that week, so the row never says `free` for someone who has the whole app.
      **Android (2026-11-24):** `MainActivity` is forced to `launchMode="singleTop"` by `good-partner/plugins/with-android-launch-mode.js` (Expo's default `singleTask` cancels a Play purchase if the user leaves mid-flow, e.g. to a bank app). The paywall footnote is per store: `paywallPage.footnoteAndroid` (falls back to `Copy.paywall.footnoteAndroid`, which names Google Play), so Android never shows the iOS "App Store" line. `com.android.vending.BILLING` arrives via the Play Billing library's manifest merge — nothing to add. RevenueCat dashboard: Play Store app *Good Partner (Android)* (`app2c6d071c7a`, `com.goodpartner.app`) with products `premium:monthly` / `premium:yearly` on the `premium` entitlement and the `default` offering's `$rc_monthly` / `$rc_annual` packages; its `goog_…` key is in EAS production. **Still open for Android:** the Google Play service-account credentials in RevenueCat, and a Play Console subscription `premium` with base plans `monthly` and `yearly` — until both exist, Android offerings come back empty.
      **Customer Center** (`RevenueCatUI.presentCustomerCenter()`) is a link at the bottom of the Profile screen, labelled by `profilePage.manageSubscriptionLabel`; a "Pro" pill shows there when the entitlement is active.
      **Still open:** RevenueCat dashboard setup — monthly/yearly products, the *The Good Partner Pro* entitlement (set `EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID` to its **identifier**, not its display name; code defaults to `premium`), and an offering — **an offering that returns no packages is now the one case that can strand a user**, so `PaywallScreen` lets them past it for the session rather than holding them at an unbuyable screen. (Onboarding no longer presents a paywall at all, so the dashboard paywall's close button is no longer load-bearing there.) Also: real `appl_…`/`goog_…` keys in place of the `test_…` sandbox key; `npx expo run:ios` (pods installed, never launched); a RevenueCat webhook so the status write isn't client-trusted; gating premium programs.
- [x] **Daily reminders:** (2026-07-29) Local-only, opt-in, off by default — `expo-notifications` schedules a rolling 14-day window of one-shot `DATE` triggers, re-armed on every app open and whenever the progress query changes. No `device_tokens` table, no Edge Function, no APNs/FCM credentials: everything needed to decide whether to notify is already on-device in `progress.lastCompletedAt`. Pure window logic in `src/utils/notifications/reminder-dates.ts` (with a `.check.mjs`), all `expo-notifications` calls behind `src/utils/notifications/schedule.ts`, preference persisted in AsyncStorage and shared in-memory via the react-query cache (`reminderQueryKey`) so the two mount points — `AppShell` and the Profile card — cannot diverge, copy and preset times authored on Sanity's `profilePage`. Design: `docs/superpowers/specs/2026-07-29-daily-reminders-design.md`.
      **Not covered — needs a server:** re-engaging users who have not opened the app in over two weeks (the window lapses), remotely changing reminder copy for already-scheduled notifications, and naming the day's action in the body (`current_day` advances on completion, not by date, so date→action is unknowable at schedule time).
      **Sharp edge:** `applySync` cancels *every* scheduled notification in the app, not just reminders — correct today because this is the only scheduler in the tree, but it will silently eat the first server push or any second local notification someone adds later.
- [~] **EAS Build:** `good-partner/eas.json` created with the three profiles — `development` (dev client, internal), `preview` (internal, Android APK), `production` (`autoIncrement`, `appVersionSource: "remote"`). No `channel` on any profile: `expo-updates` isn't installed, so channels would only produce warnings — add them alongside OTA updates if that lands. Each profile sets `environment`, so EAS pulls that environment's env vars at build time.
      (2026-09-25) Linked: `eas init` wrote `extra.eas.projectId` + `owner: thoughts-words-actions`. `expo-dev-client` was missing (the `development` profile needs it) — installed. **Why local `expo run:ios` failed on device:** not capabilities — Xcode's automatic signing on team `5Z7H53864D` hit *"Your team has no devices from which to generate a provisioning profile"*. EAS owns iOS signing now: it creates the cert + ad-hoc profile and syncs the Push / Sign in with Apple capabilities onto the App ID from the entitlements.
      **`nativewind` is pinned to exactly `5.0.0-preview.4`** — the styling stack (Tailwind 4, `react-native-css`, `withNativewind`) is v5. `5b0b499 chore: packages` let it fall to `latest` (v4), which broke Metro config loading for `expo start`, `expo run:ios` and `eas build` alike. Move to v5 rc/stable deliberately, never via a blanket update.
      **One-time, interactive (Apple ID + 2FA):** `eas device:create` (open the link on the iPhone to register its UDID), then `bun run build:ios` → log in to Apple, pick team `5Z7H53864D`, let EAS generate everything. Install from the build link, then `bun start` and open the dev client. Rebuild only when native deps/config change; re-run `eas device:create` + rebuild per new device. The development EAS env is deliberately empty — a dev client loads JS from local Metro, which reads `.env.local`. Push `preview`/`production` env vars before those builds.
- [x] **Smoke-test suite:** (2026-07-30) Four tiers, zero new dependencies — see `docs/flows.md`
      and `docs/commands.md`. Added `calculate-scores`, `match-program` and `flatten-steps` checks
      (the three highest-consequence pure functions, all previously uncovered), `scripts/content.check.mjs`
      against live Sanity, `npm run check` / `check:content` / `check:db` / `check:all`, and
      `docs/release-smoke-checklist.md` for the device pass. `flattenSteps`/`getStepId` were extracted
      from `wizard.tsx` into `components/onboarding/flatten-steps.ts` to make the resume contract
      testable; dead `matchProgram` deleted. All tiers verified green, and each check verified to
      *fail* on a mutated implementation.
      **Not covered by design:** no component rendering (no `jest-expo`/`@testing-library/react-native`) —
      the device checklist covers those flows instead. Onboarding's SQLite round trip, the celebration
      overlay, permission dialogs and IAP stay manual.
- [~] **Assets/identity:** (2026-07-30) The store-facing set is done and derived from the two
      supplied logos — `assets/images/logo_full.png` (mark on the brand indigo field) and
      `logo_min.png` (bare mark, transparent). Regenerated `icon.png` (1024, opaque — iOS rejects
      alpha), `splash-icon.png`, `android-icon-foreground.png` (mark at 62%, inside the 66% safe
      zone), `android-icon-monochrome.png` (alpha flattened to black, which is all Android's themed
      icon reads) and `favicon.png`. `app.json`: display name is now **Good Partner**, splash is
      `#F4F4FB` light / `#14132A` dark, the adaptive background is a flat `#F0F0FA` (the separate
      background PNG is gone — the mark's deep petal disappears on an indigo field), notification
      tint is `#6863CA`. Bundle IDs were already `com.goodpartner.app`.
      **Removed:** every Expo template asset (`expo-logo`, `logo-glow`, `react-logo*`, `expo-badge*`,
      `coin*`, `tutorial-web`, unused `tabIcons/`) and the `assets/expo.icon` Icon Composer bundle,
      which still held the Expo symbol — `ios.icon` is unset, so iOS uses `icon.png`. That also made
      `AnimatedIcon` dead (it rendered the Expo logo; only `AnimatedSplashOverlay` was ever
      imported), so it is gone from both the native and `.web` variants.
      **Still open:** an Icon Composer `.icon` bundle would give iOS 26 the tinted/clear variants —
      optional polish, and it needs Icon Composer.app. The **palette clash is resolved** — see
      `docs/design-system.md`; the canvas is warm paper and the accent is the logo's
      indigo, so the mark no longer fights the theme. The three exploratory Today screens in
      `docs/design/concept-{1-overlap,2-logbook,3-nightfall}.html` are superseded.
- [~] **Analytics:** (2026-08-05) PostHog, not Hotjar — Hotjar is browser-only and has no React
      Native SDK, and after the Contentsquare merger completed in July 2025 it never will.
      `posthog-react-native` covers the same ground (funnels, session replay, touch autocapture).
      Client + event vocabulary in `src/utils/analytics/index.ts`, which degrades exactly like
      `revenuecat.ts`: no `EXPO_PUBLIC_POSTHOG_KEY` and the client is null, every call a no-op, no
      provider mounted. 17 events, one per user-visible moment across the six flows above —
      identity in `auth-context.tsx` (same Supabase uuid RevenueCat gets), the onboarding funnel in
      `wizard.tsx`, `action_completed` off the mutation's `onSuccess` so a failed insert never
      counts as a kept day, `celebration_shown` per queue head so day 5's double still reads as
      two, and `paywall_viewed`/`purchase_*` carrying `source` to keep the week-one prompt and the
      day-8 gate apart.
      **The trust boundary is `src/utils/analytics/redact.ts`** — events carry ids and shapes,
      never content. It drops identity/free-text keys (`email`, `password`, `openText`,
      `reflection`) and any string over 120 chars as the net under that denylist; session replay
      masks all text inputs and images for the same reason (the account step's email field and the
      quiz's open-text answer are on screen as plain text). Covered by `redact.check.mjs`, verified
      to fail on a mutated denylist.
      **Still open:** create the PostHog project and set the key (use a separate project per
      environment rather than a debug flag), turn on "Record user sessions" in project settings,
      and `pod install` — `posthog-react-native-session-replay` and `@posthog/react-native-plugin`
      are autolinked native modules, so the JS bundle exports clean but replay needs a native
      rebuild. Neither is an Expo config plugin; nothing goes in `app.json`.

- [ ] **Supabase prod:** Create the production project, push migrations, re-review RLS, seed content-independent config.
- [ ] **Sanity prod:** Confirm production dataset, CORS origins, and deploy the Studio.
- [~] **Store submission:** TestFlight + Play internal testing; store metadata, privacy labels, screenshots.
      (2026-10-22) iOS: `npm run testflight` (production build + `--auto-submit`) added; first run needs the interactive Apple login. Tester groups live in App Store Connect — see `docs/commands.md`.
