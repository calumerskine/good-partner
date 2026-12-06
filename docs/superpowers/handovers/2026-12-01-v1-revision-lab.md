---
name: v1-revision-lab
description: Handover for the v1 revision lab, complete after its sixth slice (notifications, 2026-12-02; the Today loop, onboarding, the paywall, the end of a program and the Me tab came first). What exists in Sanity and the design system, how the lab is built and checked, each slice as built, and what comes after the lab. Read before touching docs/design/ledge/v1-revision-*, the `revision` dataset or studio-gp/scripts/import-revision.ts.
---

# v1 revision lab: handover after slice 6

## What this is for

Valentin (product owner) reviewed the 26 November TestFlight build and changed a great deal. Calum
(developer) wants every change **seen and agreed in a web lab before it is built in the app**,
because feedback on a web page is faster than feedback on a build. So the work order is: content
in the CMS, then the lab slice by slice, then the app.

| Slice | State |
| --- | --- |
| 1. The Today loop | Done, deployed at <https://good-partner-ds.vercel.app/lab/v1-revision> |
| 2. Onboarding | Done, deployed |
| 3. The paywall and the sealed letter | Done, deployed 2026-12-02 |
| 4. The end of a program | Done, deployed 2026-12-02 |
| 5. The Me tab | Done, deployed 2026-12-02 |
| 6. Notifications in full | Done, deployed 2026-12-02 |

The lab is complete, and brought up to date on 2026-12-04: round 3 of Valentin's notes is built,
and every question that was still open has a built default (see "Round 3 and the final build").
Round 3 was committed and merged to `master` (`c48e047`, `7243d16`). **Round 4, the last of
Valentin's notes on the lab (2026-12-05), is built and committed on `feat/v1-round4`: not deployed,
and no thread answered** (see "Round 4").
What is left is the little only the owner can supply (the lab's "For Valentin" section, "Only you
can supply") and then the app, phase by phase (design §15).

Before you start:

1. Pull the notes pinned to the lab (`node design-gp/scripts/feedback.mjs pull v1-revision`) and follow
   `docs/lab-feedback/README.md`. Apply them first. Round 1
   (`docs/superpowers/specs/2026-12-02-v1-revision-feedback-round-1.md`) is closed. **Round 2
   (`…-feedback-round-2.md`) is built and deployed** (2026-12-02, commit `e815997`; see "Round 2 as built"): twelve notes
   from Valentin and his drawing of Today. All twelve threads are still open: no reply or resolve has
   been sent since the deploy. He has answered five of the six
   questions asked back; which browser showed the mirrored card is still open, and the rebuilt
   turn has not been looked at in Safari.
   **Round 3 (`2026-12-04-v1-revision-feedback-round-3.md`) is built, not deployed**: five notes on
   build `dpl_EtUobC1FnjFm3Lwaha6e3FGugbPP`. Its threads, and round 2's twelve, get their replies and
   resolves only after a deploy and on Calum's word.
2. Slice 3 was built without Valentin's paywall mockup, `tgp_paywalls.html`, which is not in the repo.
   The anatomy is the paywall doc's table. If the mockup turns up, compare the stills against it.

## Read first, in this order

1. `docs/superpowers/specs/2026-12-01-v1-revision-design.md`: the design. §10 is notifications,
   §13 the Me tab, §6 the text styles, §12 the end of a program as built, §15 the build order.
2. `docs/product/specs/feedback.txt`: every decision. **It wins any conflict**, newest item first.
   Item 26 is the purchase sequence; items 15 and 22 the daily three and the ask.
3. `docs/product/specs/onboarding-spec.md`: Results. The Me tab's graph is the same graph.
4. `docs/superpowers/specs/2026-12-01-v1-revision-data-model.md` §3 (the profile's columns), §4.4
   (scores) and `2026-12-01-v1-revision-traceability.md` §3 (bugs #42, #51 and "120 years") and §6.
5. `docs/design/ledge/handover.md`: the design system's rules.
6. Then open the lab and play it from Welcome past action 20, and skim the lab's files.

Nothing under "Open" in a spec gets built as decided. It gets a default the owner can change in
the CMS, and a line in the lab's "For Valentin" section.

## Where the work lives

- Worktree `.claude/worktrees/v1-revision`, branch `feat/v1-revision`, cut from `master`. Nothing
  pushed. Work there, not in the main checkout.
- The worktree already has what git does not carry: `node_modules` in `good-partner/`,
  `studio-gp/` and `design-gp/`; `good-partner/.env.local` (pointing at `revision`); `.vercel/`.
- The main checkout still holds the original untracked `new_docs/`. `docs/product/` in the
  worktree is the tracked copy. Leave `new_docs/` alone.

## What exists

### Sanity

| Thing | State |
| --- | --- |
| Dataset `production` | Untouched. Installed builds read it. Never write to it |
| Dataset `revision` | A copy of production with the revision's model and content. Public. The branch's Studio, CLI and app env point at it |
| Schema | Additive. Slice 1: `action.feedbackType`; `program.stages[]` and `reasonInDifficulty`; `programSequence`; `v1:` groups on `todayPage` (`loop.ts`), `paywallPage` (`offer.ts`), `profilePage` (`me.ts`); `config.scoreSteps` and `config.formats`. Slice 2: a `v1:` group on `onboardingFlow` (`onboarding/v1.ts`) with one object per step: `welcome`, `setup`, `intro`, `quiz`, `freeText`, `results`, `account`, `signIn`; and `otherReason`, `otherProgramsTitle` on `todayPage.programScreen` |
| Content | 107 actions, 8 programs of 4 stages, 45 sequences. Every `v1:` copy field is filled. No em dash anywhere |
| Not done | **`onboardingFlow.steps` is not restructured.** It still holds the old quiz steps and the trial and bridge steps, because the current app needs them until the onboarding build. The lab reads the 13 questions out of those steps and the copy out of the `v1:` group |

How copy works: **the schema's `initialValue` is the single source.** `copy()`, `lines()`,
`choices()` and `clock()` in `studio-gp/schemaTypes/shared/copy.ts` define a field with the
owner's wording. `scripts/import-revision.ts` walks those definitions (`copyDefs`) and fills
whatever is empty in the dataset; it never overwrites an editor's change. So to add copy: add the
field, run the import, run the export. A line with no source in the specs gets `DRAFT.` at the
start of its description.

### The lab

| File (in `docs/design/ledge/`) | Holds |
| --- | --- |
| `v1-revision-lab.html`, `.css` | The page shell and page furniture only. No app style lives in the lab's CSS |
| `v1-revision-lab.js` | Today: the simulator, the sheets, its stills; the runs (`beginRun`, `startNext`) and what follows action 20 (`toEnd`). And the page itself, the live phone and the click routing. One IIFE |
| `v1-revision-onboarding.js` | Onboarding: `R1_ONBOARDING(K)`, called once by the lab with the shared helpers. Returns the screens, the hands, the panel and the stills |
| `v1-revision-offer.js` | The paywall and the sealed letter: `R1_OFFER(K)`, called once by the lab. Returns the two full screens (`screen(s, d)`), `nextProgram`, and `STORE`, the stand-in prices. The routing and the purchase stay in `v1-revision-lab.js` |
| `v1-revision-ending.js` | The end of a program: `R1_ENDING(K)`, called once by the lab. Returns the four full screens that follow action 20 (`moment`, `letterBack`, `letterOpen`, `next`), the other-programs sheet and `offer(s, d)`: who the next-program screen offers this user. The routing, the purchases and the second run stay in `v1-revision-lab.js` |
| `v1-revision-me.js` | The Me tab: `R1_ME(K)`, called once by the lab. Returns the tab's `body(s, d)`, its sheets (`sheet(s)`: the evening time, sign out, the subscription stub) and `facts(s, d)`. The tab bar, the hands that change a setting and what signing out does stay in `v1-revision-lab.js` |
| `v1-revision-notifications.js` | Notifications: `R1_NOTIFY(K)`, called once by the lab. Returns the lock-screen still (`lockShot`), the table of all nine (`table`), the five-week strips (`calendar`) and the banner of the panel beside the live phone (`banner`), with each one's words (`textOf`). The planner, the clock, the months it draws and what a tap does stay in `v1-revision-lab.js`. A lock screen is the system's, so its styles are in the lab's CSS, not `ledge.css` |
| `v1-revision-loop.js` | The rules as pure functions (`LOOP`). Notifications: `notificationPlan`, `sequenceAnchor`, `purchaseSequence`, `notificationOpens`. The daily loop (data-model §4); onboarding's: `onboardingSteps`, `leftCount`, `stepTogether`, `setupComplete`, `quizScores`, `rankPrograms`, `programReason`, `startHere`, `strongest`, `analysisAccepts`, `analysisFallback`, `emailOk`; the paywall's: `paywallVariant`, `paywallBlocks`, `softOfferDue`, `afterPurchase`, `letterOk`; the ending's: `canStart`, `programEndStep`, `nextPrograms`, `repeats`; and the Me tab's: `gains`, `monthsBetween`, `together`, `lowest`, `blindSpotFact`, `bandOf`, `stepClock`, `needsConfirm`. Loaded as a script by the lab and required by Node in its check |
| `v1-revision-lab-data.js` | **Generated** from `revision`. Never edit it |
| `parts.js`, sections "v1 revision parts" | The new shared components. They take copy as arguments |
| `lab-feedback.js`, `.css` | **Not the lab's:** the shared note-pinning layer (`docs/lab-feedback/README.md`). It reads `globalThis.LAB_CONTEXT`, which `v1-revision-lab.js` sets: keep its labels true when you add a view or a sheet (the smoke run asserts them) |
| `ledge.css`, section "v1 revision" | Their styles, and the six text styles behind `body[data-type="r1"]`, which only the lab sets |

How the lab is put together:

- `sim` is one person. Before the account exists it is `{ onb }`, the onboarding half's state;
  after, it is the Today user from `newSim()` / `scenario({...})`. Play it starts at Welcome
  (`#today` in the URL starts it on the first Today).
- `run(name, arg)` routes a press: to `ONB.HANDS` while `sim.onb` exists, to `HANDS` after. An
  onboarding hand that returns `{ enrol }` or `{ signedIn }` ends onboarding
  (`leaveOnboarding`): the account step hands the quiz's own scores, program and living situation
  to `newSim`, so the run and its profile follow the answers.
- Onboarding: `screen(o)` returns `{ file, body, foot, cls, pre, sheet }` for the step `o.i` of
  `STEPS` (or a side screen: sign-in, the code). `derive(o)` turns the answers into scores, the
  ranking, the reason and Start here by calling `LOOP`. `PERSONAS` are three filled-in users for
  the panel's "Answer for me" and for the stills.
- Today: `derive(s)` turns a state into what is on screen; `todayBody(s)`, `programBody(s)` and
  `sheetFor(s)` render it. A screen returns `{ body, foot }`: the body scrolls, the foot is pinned.
- A full screen over Today is `s.ui.screen`: `"paywall"`, `"letter"`, `"sealed"` are `OFFER`'s, and
  `"moment"`, `"letterBack"`, `"letterOpen"`, `"next"` are `ENDING`'s. `phoneHtml` then draws
  `fullOf(s).screen(s, d)` and no tab bar. `openPaywall(trigger)` picks the variant (`soft`, `gate`
  or `finished`) and only the gate stamps `flags.paywallSeenOn`. `HANDS.buy` sets the entitlement and
  goes to the letter unless `flags.letterAsked`; `resume()` returns to Today and deals the action
  the purchase was for. `s.letter` holds what was sealed. `s.launch` and `s.offer` (`monthly`,
  `upgrade`, `quotes`) are the panel's switches for what the store and the CMS hold.
- One user, several runs. `s.run` is the program in hand; `s.history` holds the finished ones
  (program, completions, action ids, days). `scoresOf(s)` counts every action of every run and one
  bonus per finished program; `completedIds(s)` and `nextList(s, scores, rel)` feed the ranking.
  `s.run.startScores` is the dashed outline on that run's moments. `s.owned` is the list of
  programs bought on their own; `s.ent` stays the panel's one word.
- The Me tab is `s.ui.view === "me"`: `phoneHtml` draws `ME.body(s, d)` under the same tab bar,
  and `sheetFor` asks `ME.sheet(s)` first. In Play it the phone keeps a screen's height on that
  tab and its body scrolls (`.metab`); `renderLive` restores the scroll after a press. A still
  shows the whole tab, or a screen's height from the foot under a sheet (`.clip`). The user
  carries `account` (`via`, `email`, `confirmed`), `togetherMonths`, `joinedOn` and `blind`, handed
  over by onboarding's `enrolment(o, via)`; `kept()` carries them from preset to preset.
- After action 20, `toEnd()` asks `LOOP.programEndStep` what is next and opens it: the moment, the
  letter, the next-program screen, the upgrade, or straight into a program already bought.
  "Choose your next program", both Continue buttons and `resume()` after a purchase all call it.
  `startNext(s, programId, rel)` begins the next run.
- Notifications: `derive(s).plan` is what the app would set now. `s.planned` is what the device
  holds: the plan as it stood the last time the app was used. Every user action clears it and
  `run()` clears it after any press except a clock move or a preset, so moving the clock is the
  phone in a pocket and a user who stays away runs the plan dry. `advance(s, to)` delivers from
  it into `s.outbox`. `paidBefore(s)` stands for the store's purchase history. `month()` runs a
  scripted user for five weeks for the strips; `unpaid()` and `away()` are the two new people.
- The live phone and the still gallery use the same renderers. Only elements inside `#live` and
  `#panel` act on a click. A one-off effect is a class set through `fx` and cleared after the
  render. `later(ms, fn)` is for what happens on its own (the analysis arriving).

### Checks, all passing at handover

| Command | From | Covers |
| --- | --- | --- |
| `node --test docs/design/ledge/v1-revision-loop.check.mjs` | repo root | The rules (56) |
| `node docs/design/ledge/v1-revision-lab.smoke.cjs` | repo root | The lab against a stub DOM: onboarding by hand and for a thriving, a drifting and a strained user to an Active first action; sign-in; a full day; every preset; action 20; the soft offer, the paywall on One more today, away and back to Return, a purchase, the sealed letter and action 6; the waiting blocks; the upgrade; a one-shot holder and a subscriber meeting no paywall; then action 20 through the moment and the opened letter to the next-program screen and a second program's first action, the one-shot holder through Upgrade by either purchase, a lapsed subscriber, the store still loading; then the Me tab: a new account made with an email, there and back from every preset, the three settings and what they change beside the phone, the system prompt raised from the tab, both ways of signing out; then notifications: two weeks set ahead, thinning to one last line, and the plan run dry, a free user walked by the clock through days 1, 3, 7 and 30 and what a tap on each opens, the price notice with its tick, its date and its switch, a purchase, a refusal, a lapsed subscriber, and the ten lock screens and five strips on the page. No "undefined" on screen |
| `node --test scripts/revision-sources.check.mjs` | `studio-gp/` | The import's parsers |
| `npx tsc --noEmit -p .` and `npx sanity schema validate` | `studio-gp/` | Schema |
| `npm run check:content` | `good-partner/` | The dataset, now with the onboarding copy and the shape of the quiz. **8 failures are expected**: they fail on production too and are old fields the revision retires (`deckLabel`, `deckA11yLabel`, `doneTodayBody`, `finaleBookCaption`, three `bridgeStep` fields, `quizMessages`). Anything else is yours |
| `npm run lint`, `npm run check` | `good-partner/` | Unchanged app code: zero warnings, 471 checks |
| `npm run build` | `design-gp/` | The site. It fails on a link between Ledge files that has no route |
| `npm run check`, `npm run typecheck` | `design-gp/` | The feedback record, its retry and the digest (13); the route and store types |

## Slice 3 as built

- **The paywall is a full screen** on paper with its own close. Header, whose program it is about,
  the annual plan as one flat navy card (`planCardR1`), the one-shot as a line of text, then the
  blocks that wait on a decision, then Restore and the legal links. The button is pinned, with what it
  buys under it (`buyCaptionR1`).
- **No copy was added.** Every line is in `paywallPage`'s `v1:` group already. The export now also
  carries the build's `restoreLabel`, `termsLabel` and `privacyLabel` as `R.paywall.legal`.
- **Prices** are `OFFER.STORE`, the paywall doc's figures standing in for the store.
- **The sealed letter** is asked once per user. Seal it plays the envelope and goes on to Today by
  itself after 2.6 s; a press goes on at once.
- **Welcome** changed after a note pinned to the lab: the drifting glyphs gave way to
  `welcomeRingR1`, the six dimension tokens on the six points of the graph around the logo.
- **Not built:** the purchase reminders (design §10.3). They are the notifications slice.

## Slice 4 as built

- **Action 20 has no Done card.** The Feedback closes onto the program moment, a night screen:
  the four stage names ticked (`stageSealsR1`), the graph with the bonus landing mint on the
  program's dimension and the step written under it (`bonusR1`), the title, the days, confetti once
  (`confettiR1`). One button, no close. Its beats are a table in the lab's section.
- **The letter comes back sealed** (`letterBackR1`) and the user opens it (`letterOpenR1`): the note
  under the day it was written and the question it answered. Paper on the night ground keeps its
  light values in both themes. Shown once; a skipped letter is skipped here too.
- **The next-program screen** is on paper with a close: the state again (`segR1`), one recommended
  program as the one navy card (`nextPickR1`), "Start this program" pinned, the rest in a sheet with
  locked ones flat at the end (`lockedRowR1`). The state answered is applied when a program starts.
- **Everyone who is not a subscriber** meets Upgrade. The annual plan goes on to the next-program
  screen; the one-shot line buys the recommended program and starts it at once.
- **Today rests on the finished program** (`finishedCardR1` and the graph) until the next one
  starts. Its button waits while the store is loading.
- **Copy added:** `todayPage.programEnd` (`continueCta` and `openLetterCta` are drafts;
  `letterDate` is the build's line). Everything else was already in the CMS. The export now carries
  `programEnd`, `nextProgram` and each program's `next` (its `nextPrograms`, the tie-break).
- **The panel** has an "After action 20" row to open any of the four screens on a finished user,
  and a "What comes next" table: the ranking for the state answered, each program's one reason, and
  how many of its actions this user has already done.
- **Not built:** the check-in's second and third questions; a place to read the letter again.

## Slice 5 as built

- **The tab, top to bottom:** the identity card (`identityR1`, the screen's one navy card: the
  account's address, the identity line, three stat tiles), the confirm row when the account needs
  it (`quietRowR1`), the graph, three lines (`insightsR1`), the three settings, then Manage
  subscription for a subscriber and Sign out.
- **The graph** is `spiderR1` with a new `gains` option: "+6" beside the score in `--success`,
  the Done card's green. The dashed outline (`s.baseline`) and its legend (`ghostLegendR1`) appear
  only once a score has moved.
- **Focus** is the program's primary dimension. **Where to grow** is the lowest score today. The
  lines read "{dimension} {band}." from each dimension's `scoreBands` (now exported as `bands`).
- **The settings are on the tab.** The two times are pieces that press (`settingRowR1`) and open
  a sheet; the offers switch is a flat row (`switchRowR1`) that rests until notifications are
  allowed. "Turn on notifications" raises the system prompt for a user never asked; "Open
  settings" stands in for the trip to the system's settings for one who refused.
- **The morning-time rule changed.** `dayKey` is now
  `max(key by the new time, morningChangedOn, enrolledOn)`; `morningPrev` and `morningInForce` are
  gone. The old rule made a time moved earlier wait a day longer than Today said (data-model §4.1).
- **Signing out** opens a sheet. An unconfirmed account is warned and its main button is Cancel.
  In the lab, signing out goes back to Welcome.
- **Copy:** `profilePage`'s `v1:` group gained `insightLine`, `confirmResend`, `confirmSent`,
  `signOutTitle`, `signOutBody`, the settings' title, subs and sheet title, and `turnOn`; drafts
  are marked. Seven older fields of the page the tab keeps (`PROFILE_KEPT` in `me.ts`) were empty
  in `revision` and are now seeded by the import. The export carries them as `R.me.kept`.
- **The panel** has an "Account" row: Apple or Google, an email not yet confirmed, a confirmed one.
- **Not built:** deleting an account (both stores require it; traceability §6.6, question 26); a
  place for the opened letter; the two app bugs behind this tab (#42/#51 and "120 years"), which
  are phase 2 work in the app.

## Slice 6 as built

- **Eight notifications, each a still on a lock screen** at the minute it arrives, with who gets
  it and what a tap opens: the daily three (and the evening one held down, with its two answers),
  days 1, 3, 7 and 30, and the price notice. The lock screen is a drawing of iOS in the system's
  type, the same in both themes but for its wallpaper and material.
- **Five phones over five weeks** (`calendar`): a subscriber acting six days a week, someone who
  stops after three actions, someone who finishes stage 1 and does not pay, the same with offers
  ticked, and one who buys on day 3. Each strip is the real planner run on a scripted user.
- **The planner now sets everything ahead:** fourteen mornings, or the purchase sequence for
  someone locked out who has never bought (design §10.3, data-model §4.9).
- **Decided against this slice's first brief:** the offers switch gates only the price notice.
  FB 26 sends the four reminders to everyone who allowed notifications, and it wins.
- **Play it:** the lock screen sits under the clock, with "Next notification", "+1 week" and
  "Tap it" on the newest delivered one. "Offers" and "Launch ends" are the two new switches;
  the store holds no end date as it will ship, so no price notice goes out by default.
- **No copy was added.** The eight lines were already in the CMS. Nothing changed in Sanity.
- **Not built:** the long-absence taper (open in the Today spec), a title line, and anything for
  a lapsed subscriber or a user between two programs: all four are questions for the owner.

## Round 2 as built

Valentin's second round (`docs/superpowers/specs/2026-12-02-v1-revision-feedback-round-2.md`),
with his answers. Built and deployed on 2026-12-02 (commit `e815997`).

- **Today is his drawing, in every state** (`todayHeadR1`, `stageTilesR1`, `todayCornerR1`): the
  program name as a white pill, a lavender corner piece, the stage as the title in a new role
  (`t-today`, 26/32), its intent, five numbered tiles. Done is mint and opens that action's sheet,
  today's is ringed, later ones are grey. All five are pieces on Today; on the program screen the
  later ones stay flat. `LOOP.position` returns `tiles`, not `dots`.
- **Gone from Today, on his word:** the action number, "1 of 20 actions", the weekly count and the
  five dots. `actionNumber`, `stageLine`, `stageDots` and `weeklyCount` left `parts.js`. Only the
  pill opens the program screen. Tomorrow's card shows in Done only.
- **Results is about the person.** `LOOP.analysisAccepts(text, programNames)` refuses a program's
  name and the word "program"; neither fallback names one. The three hand-written texts are in
  `ANALYSIS` in `v1-revision-onboarding.js`, one per person of "Answer for me".
- **The reason has its own card** on the program screen's locked form (`reasonCardR1`), with the
  program's dimension token. A program picked from the sheet shows its own reason.
- **"Other programs" rows are in their dimension's colours** (`programRowR1` with `dim`), in
  onboarding and after action 20. Locked rows stay flat and grey.
- **The intro's six tokens select** (`dimPickerR1`), Presence first, with one line about the one
  picked. Continue is live throughout.
- **Numbers and times can be typed.** `numStepR1` and `timeStepR1` hold a real field. The rules are
  pure and checked: `LOOP.typedNumber`, `typeTogether`, `parseClock`, `typedClock`, `typedLater`.
  A typed field commits on leaving it or on Enter (`data-typed`, the `change` listener in
  `v1-revision-lab.js`); typing never re-renders the phone.
- **Welcome:** the logo at 162px (75%), the title on two lines and the tagline, centred.
- **The card's turn** no longer relies on `backface-visibility`: at rest one face is drawn with no
  3D and the other is `visibility: hidden`; they swap edge on (`.r1card .flip` in `ledge.css`).
  The design system's own `.flip` is unchanged.

**In Sanity (`revision` only):** `welcome.title` is a two-line text field; `intro.body` and the two
analysis fallbacks have new wording; the six `config.dimensions[].description` are filled (the
field existed and was empty); `position.actionNumberFirst` and `position.weeklyCount` are out of
the schema and unset from the dataset. Two tables in `revision-sources.mjs` make that possible
without breaking "the import never overwrites": `SUPERSEDED` (a seeded line is replaced only where
the dataset still holds the old default) and `RETIRED` (fields the import unsets).

**Where the build differs from the round's text:**

- A hand-written analysis shows only for a result with the same strongest dimension and the same
  Start here as the person it was written for. Other answers picked in Play it get the fallback.
  The round said one fixed text per state; a fixed text would claim a strength the graph beside it
  contradicts.
- The retired copy is unset from `revision`, not left unread. A value with no field shows in the
  Studio as an unknown field.
- One still draws the system's number pad (`setup · typing the years`), styled in
  `v1-revision-lab.css` because it is the system's and not Ledge's.

**Not done:**

- **No thread replied to or resolved.** That waits for Calum's word. Then reply and resolve per
  `docs/lab-feedback/README.md`, and pull and commit the record. The mirrored-card thread
  (`c_64b2959e4a`) stays open until the turn has been seen in Safari.
- **Not looked at in Safari.** The turn was checked in Chrome only. It was rebuilt so that it does
  not depend on the behaviour that failed, but nobody has seen it in the browser that failed.
- **The strained fallback is still a draft** ("Things are hard right now. Your strongest area is
  {top}."). It was not quoted to him.
- **The app's analysis prompt** does not exist. "Built from the 13 answers" is a rule for it and
  cannot be checked in the lab.

## Round 3 and the final build (2026-12-04)

Spec: `docs/superpowers/specs/2026-12-04-v1-revision-feedback-round-3.md`; its last section, "As
built", says where the build differs from the text above it.

**Round 3, as built:**

- **One tap** (`c_cc366a869f`). `obAnswer` records the pick and sets `later(LOOP.QUIZ_ADVANCE)`.
  The move is dropped if the step has changed or anything has moved since (`o.moves`), so Back or
  Continue inside the 350 ms is safe. `LOOP.quizAdvances` is false with a screen reader.
- **Done pins nothing** (`c_86b9160025`). `todayBody`'s Done branch returns `foot: ""`; the
  buttons are `.r1tail` in the body, right under the score, and `nextLineR1` closes the page
  (`margin-top: auto`). He asked for the buttons at the very bottom. On an 844 pt phone that hid
  One more today on every ordinary day with nothing to say it was there, so they follow the
  score. This is said to him in "For Valentin".
- **The beat of Did it** (`c_f51cd577c1`). All CSS, in `ledge.css` under "Did it: the beat":
  every delay is `--at` plus its own time. `ui.sheet = "feedback"` is still set at once; the sheet
  has `rise beat full|short` and waits by `animation-delay` (1200 or 600 ms), as does its scrim.
  `LOOP.beatOf({ oneMore })` picks the form from the day's row. A tap during the beat is taken by
  `skipBeat()` in the click listener: it finishes what is in flight and starts the sheet. The
  still `today.done · the stamp` is `ui: { fx: "stamp", hold: true }`: `.fx-hold` sets
  `--at: -380ms` and pauses everything. The header's tile holds today's look with `tileWait` until
  its beat, and no longer pops a second time when the Feedback closes.
- **Tomorrow, one line** (`c_351c312ade`). `nextLineR1({ label, aria, act })`; the label is still
  `todayPage.nextCard.label`, the screen reader's sentence is the new `nextCard.a11y`.
- **The soft offer waits** (`c_fc1cda64c2`). `softLater()` runs at the end of every press and on
  any touch, scroll or key inside `#live`; it arms `LOOP.SOFT_OFFER_WAIT` only when `softReady`
  (Today, no sheet, no screen, `LOOP.softOfferWindow`, `LOOP.softOfferDue`). `flags.softOffer` is
  set in `openPaywall("soft")`, when it rises. On the live phone it is a layer over Today
  (`softLayer`, `.r1over`, `.r1dim`), and `closeOffer` sets `ui.fx = "softDown"` so it slides
  back down; stills draw it as the full screen.

**Settled with it, each a recommended default:** deleting an account (Me tab, sheet `delete`,
`profilePage.account`); the opened letter kept on the Me tab (sheet `letter`); "Signed in with
Apple" for a relay address (`LOOP.hiddenEmail`); a long absence as the Today spec proposes
(`LOOP.MORNING_DAYS`, `LAST_CALL_DAY`, the ninth notification `stillHere`); no evening check
within an hour of "I'm on it" (`LOOP.EVENING_FLOOR`, `row.onItAt`); the soft offer's own chip line
(`paywallPage.body.programChipSoft`); Return's line with `{n}` for the locked stage (the import's
`SUPERSEDED` moves the old line); program 7's own reason (`REASON_SUPERSEDED`); "Edit" and "No
answer" in the CMS. Design §17 calls 36 to 45 and traceability §6.8 record them.

**Not done:**

- **Not committed and not deployed.** Calum asked for the build, not for either.
- **No thread replied to or resolved**, round 2's twelve included.
- **Valentin has not answered** whether the stage and "Together" may leave tomorrow's line. Built
  as dropped.
- **The burst and the haptics need a device.** The lab shows timing and order.
- **Still not seen in Safari:** the card's turn, and now `:has()` and custom properties inside
  `@keyframes` (`tileWait`), which the beat uses.
- **`docs/product/specs/today-spec.md` is Valentin's** and was not edited. It still describes
  tomorrow's card, a pinned One more today and 14 mornings.

## Round 4 (2026-12-05)

Spec: `docs/superpowers/specs/2026-12-05-v1-revision-feedback-round-4.md`, the owner's last notes
on the lab. Six threads open: four changes, two left as built.

- **The free block** (`c_304ae2d1b2`) is his line: "Complete 5 actions to get through Stage 1, one
  a day, at your own pace." `todayPage.programScreen.freeBlock`'s `initialValue` changed, and
  `SUPERSEDED` in `revision-sources.mjs` moved the dataset's old line to it.
- **No intro line on the first Today** (`c_f6e0d92737`). `todayBody`'s card branch no longer reads
  it; `todayPage.position.firstTimeIntro` left the schema and is in `RETIRED`, so the import unset
  it from `revision`. `.aboveline` stays: the carried-over line uses it.
- **Done's order** (`c_351c312ade`): the card, the score, the note, `nextLineR1`, then `.r1tail`
  (One more today, Add a note). `.r1tail` has `margin-top: auto`; `.nextline` no longer does. On
  the 844 pt live phone, on a day with a two-line celebration line, One more today starts at the
  fold and is met by scrolling, as his round 3 note asked; on a page that fits, the section rests
  at the bottom of the screen. The smoke run asserts score, note, line, buttons in that order.
- **The soft offer waits 4 s** (`c_fc1cda64c2`). `paywallPage.variants.soft.waitSeconds` (number,
  default 4, 1 to 30) is exported with the paywall's variants. `LOOP.softOfferWait(seconds)` turns it
  into milliseconds and falls back to `LOOP.SOFT_OFFER_WAIT` (now 4000) on anything unusable; the
  lab reads it once as `SOFT_WAIT`, and every "N seconds" on the page is written from it.
- **Not changed:** `c_86b9160025` (Done's button over the score, built in round 3) and
  `c_b06f33abda` (typing a time, built in round 2). Both are for the device pass.
- **In Sanity (`revision` only):** one transaction (`lKqDzsYlHtb2ygXHAdVIpx`); a second dry run
  plans nothing.

**Not done:** no deploy, and no reply or resolve sent. The round's "Ready to send" section has the
exact commands, to run after a deploy and on Calum's word. Valentin's own specs
(`docs/product/specs/today-spec.md`, `onboarding-spec.md`) still carry the old intro line and free
block; they are his and were not edited.

## After the lab

1. Pull the pinned notes (`node design-gp/scripts/feedback.mjs pull v1-revision`) and run a
   round as `docs/lab-feedback/README.md` describes.
2. Get the owner's answers to traceability §6. The ones that block a phase are marked there.
3. Build in the app in the order of design §15. Each `LOOP` function becomes a module with its
   check; `v1-revision-loop.check.mjs` is the list of cases to carry over.

## Design calls made so far that you should keep to

- The main button is pinned in the phone's foot. So is the program screen's free block. **The one
  exception is Today's Done state** (round 3): nothing is pinned there. Since round 4 the page
  reads card, score, note, tomorrow's line, then the buttons, which close it.
- A "toast" in the spec is a line that rises in place (`noticeR1`). Ledge has no floating toast.
- No dimension, and no dimension colour, in the daily flow or on a quiz question. Dimensions
  appear on Welcome's ring, the intro, Results, the Me tab, the card's back, the reason card on
  the program screen's locked form, and the rows of the two "Other programs" sheets (round 2).
- "Conversation" reads "Together" on the meta row. Intensity is three bars; the word appears only
  on the onboarding form of the program screen.
- One reason per recommendation, and it only claims "the most room to grow" where that is true.
- Motion seen many times in a row is short and plain (the question swap). Reward motion stays
  where something is earned: the graph drawing, the card being dealt, the seal.
- A full screen over Today has its own close top left, or no way back at all when the step cannot
  be undone (the letter, the program moment). What the main button buys is written under it.
- The night ground is for Welcome and the end of a program only. What lies on it looks the same
  in light and dark.
- A screen that offers a choice shows one recommendation, as the one navy card, with the rest one
  tap away.
- Mint means done and nothing else. A list of promises wears plain ticks.
- A block that waits on a decision is off until its content exists, with a panel switch to judge it.
- Pick the visual direction yourself. Ask Calum only about facts he holds.

## Traps

- `body[data-dir="v2"] .ledge.static.hue-gray > .face` repaints a static grey piece as a white
  card. A navy piece that must not press cannot use `.static`: `.plancard` is a plain block.
- A flip card is as tall as its taller face. Keep the back short or the front gets a blank band.
- `sync-ledge.mjs` rewrites links between Ledge files and fails the build on one with no route.
  Any new page needs an entry in `design-gp/src/content.json`. A new script file needs a `<script>`
  tag in the lab's HTML and a place in the smoke run's file list, nothing else.
- The import refuses `production`. Leave it that way.
- Typing in the live phone must not re-render it (the caret is lost). `ONB.onInput` and the
  `letterfield` branch of the lab's `input` listener move the state and the one button that depends
  on it.
- A rule such as `.wring svg` also catches the icons inside the tokens it holds. Use `>`.
- The smoke run's stub DOM returns the same element for every id, with a value already in it, and
  keeps only the last `setTimeout`: `wait()` runs it.
- `check:content` fails on a retired word in any `v1:` copy: `kept`, `streak`, `diary`,
  `journal`, "Day N". Read your drafts for them before the import.
- `scenario({ ent: "free", done })` stops at action 5: a free user is locked there. A user who got
  further and holds nothing now is built subscribed and then lapsed, as `finished({ ent: "free" })`
  does.
- `spiderR1` reads `--spider-ink` and `--spider-ghost` for its numbers and outline; `.stage` sets
  them. On paper they fall back to the content and muted colours.
- The RTK shell hook rewrites `grep`: `grep -n` fails. Use `rtk proxy grep -n …`.
- `PRESETS` are pressed by number in the smoke run. Add new ones at the end.
- A press on the tab bar while a full screen is up does nothing, by design: a full screen has no
  tab bar. `beginRun` keeps `ui.view` when it is `"me"`, so a preset can open on the Me tab.
- `HANDS.sys` only finishes the ask when one is pending (`ui.pending`): the system prompt is also
  raised from the Me tab, where nothing is waiting to go Active.
- A scenario clears the lock screen but keeps the purchase reminders already delivered: each goes
  out once, and the planner reads `s.outbox` to know which have.
- A preset must not be followed by a re-plan (`CLOCK_ONLY` in `run`), or "Sixteen days away"
  would open with fourteen fresh mornings.
- The lock-screen stills take their time and date from a real plan (`due(s, type)` in
  `gallery`). Change a scenario's dates and the stills and the smoke run's dates move with it.
- `good-partner/.env.local`, `design-gp/.env.local` and `.vercel/` are gitignored copies. A fresh
  worktree will not have them.

## The loop for each change

1. Schema field (if copy), then from `studio-gp/`:
   `APPLY=1 npx sanity exec scripts/import-revision.ts --with-user-token` (run it without `APPLY`
   first and read the plan), then `node scripts/export-lab-data.mjs`.
2. Rule in `v1-revision-loop.js` with a check; screen in the lab with a still in the gallery.
3. Run the checks in the table above. Extend the smoke run to walk your flow.
4. **Look at it.** The smoke run cannot see a layout bug. Headless Chrome writes a PNG you can
   read, with three things to know:
   - It fails without a word above about 16,000 px of height, and the page is taller than that
     now. Shoot one section at a time: copy `v1-revision-lab.html` to a scratch file with
     `<base href="file://…/docs/design/ledge/">` in its head and a style that hides
     `.lab-sec:not(#your-section)`, `.lab-pitch` and `.lab-cols`, then
     `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1720,1500 --virtual-time-budget=7000 --screenshot=out.png "file://…/scratch.html"`.
     Add `#dark` for the dark theme.
   - To shoot the live phone in a state, add a `<script src>` to the scratch copy that clicks
     `#live [data-act="…"]` or `#panel [data-act="…"]` elements.
   - An animation that starts after load does not advance reliably under `--virtual-time-budget`.
     Add `#live * { animation: none !important }` to the scratch copy to see where things come to
     rest. To see a moment part-way through, have the scratch copy's script end with
     `document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 1700; })`: every
     animation is then held at that many milliseconds, delays included. How it feels still needs a
     real browser.
5. Add what you decided or drafted to the lab's "For Valentin" section.

Deploy only when Calum asks: `cd design-gp && npm run build`, then `vercel deploy --prod --yes`
from the worktree root.

## Open with the owner

**As of 2026-12-04 nothing below blocks a phase.** Each item named in the paragraphs that follow
either has a built default now (traceability §6.8) or is kept as built with the decision
recorded. What only the owner can supply is in the lab under "Only you can supply": real quotes,
a monthly price, the refund wording, the date launch pricing ends, the model for the analysis,
the 4.5.4 call, and his eye on the drafts. The paragraphs are kept as the record of what was
raised.

The lab's "For Valentin" section lists each slice's calls and draft lines; traceability §6 lists
the rest. From slice 2, five are rules and not looks, and worth raising before the onboarding
build: a thriving user whose lowest score is Resilience (no program open to them is built on it);
the blind spot's 15 points, now visible on Results; the reason line on a program that is not the
recommended one; the fallback text for a strained user; and four stage intensities that read Easy
in stage 3 or 4.

From slice 3, worth raising before the paywall build: whether quotes show on every variant or only
on Standard; the soft offer's "Stage 2 of 4 is ready for you" one action in; Return's line naming
Stage 2 for a user locked at a later stage; and the upgrade screen with no credit package, which
has no button line of its own.

From slice 4, traceability §6.5 has six, all rules: the strained user offered Warmth under pressure
straight after Getting through this (12 of 20 actions repeat); the strained user with both done,
who has nothing to start; the one-shot holder's recommendation made without a check-in; whether
the opened letter is kept; a new program's first action on the day action 20 was done; and
Upgrade's headline when nothing is left. None of them blocks the Me tab.

From slice 5, traceability §6.6 has six. One is not a matter of taste and is worth raising now:
**the app has no way to delete an account, and both stores require one.** The rest are rules:
what Focus names, whether the three lines follow today's scores, the way back to notifications,
the relay address on the card, and what the no-scores state says without its button.

From slice 6, traceability §6.7 has seven. One is a review risk and worth raising before the
notifications build: **the four purchase reminders go to every user with notifications on, and
each opens a paywall**, which guideline 4.5.4 may count as marketing without an opt-in. The rest
are rules: a lapsed subscriber and a user between two programs hear nothing, where the price
notice goes when its morning is taken, the evening check minutes after "I'm on it", the same
morning line fourteen days running, and no title line.
