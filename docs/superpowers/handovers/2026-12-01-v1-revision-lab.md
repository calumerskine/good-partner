---
name: v1-revision-lab
description: Handover for the v1 revision lab after its fifth slice (the Me tab, 2026-12-02; the Today loop, onboarding, the paywall and the end of a program came first). What exists in Sanity and the design system, how the lab is built and checked, and the brief for the last slice (notifications in full). Read before touching docs/design/ledge/v1-revision-*, the `revision` dataset or studio-gp/scripts/import-revision.ts.
---

# v1 revision lab: handover after slice 5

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
| 5. The Me tab | Done and committed. **Not deployed**: the live site shows slices 1 to 4 |
| 6. Notifications in full | **Yours** |

Before you start:

1. Pull the notes pinned to the lab (`node design-gp/scripts/feedback.mjs pull v1-revision`) and follow
   `docs/lab-feedback/README.md`. Apply them first. Round 1
   (`docs/superpowers/specs/2026-12-02-v1-revision-feedback-round-1.md`) is closed.
2. Slice 3 was built without Valentin's paywall mockup, `tgp_paywalls.html`, which is not in the repo.
   The anatomy is the paywall doc's table. If the mockup turns up, compare the stills against it.

## Read first, in this order

1. `docs/superpowers/specs/2026-12-01-v1-revision-design.md`: the design. §13 is the Me tab, §6
   the text styles it leans on, §12 the end of a program as built.
2. `docs/product/specs/feedback.txt`: every decision. **It wins any conflict**, newest item first.
   Search it for the Me tab, the profile and the settings.
3. `docs/product/specs/onboarding-spec.md`: Results. The Me tab's graph is the same graph.
4. `docs/superpowers/specs/2026-12-01-v1-revision-data-model.md` §3 (the profile's columns), §4.4
   (scores) and `2026-12-01-v1-revision-traceability.md` §3 (bugs #42, #51 and "120 years") and §6.
5. `docs/design/ledge/handover.md`: the design system's rules.
6. Then open the lab and play it from Welcome past action 20, and skim the four lab files.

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
| `v1-revision-loop.js` | The rules as pure functions (`LOOP`). The daily loop (data-model §4); onboarding's: `onboardingSteps`, `leftCount`, `stepTogether`, `setupComplete`, `quizScores`, `rankPrograms`, `programReason`, `startHere`, `strongest`, `analysisAccepts`, `analysisFallback`, `emailOk`; the paywall's: `paywallVariant`, `paywallBlocks`, `softOfferDue`, `afterPurchase`, `letterOk`; the ending's: `canStart`, `programEndStep`, `nextPrograms`, `repeats`; and the Me tab's: `gains`, `monthsBetween`, `together`, `lowest`, `blindSpotFact`, `bandOf`, `stepClock`, `needsConfirm`. Loaded as a script by the lab and required by Node in its check |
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
- The live phone and the still gallery use the same renderers. Only elements inside `#live` and
  `#panel` act on a click. A one-off effect is a class set through `fx` and cleared after the
  render. `later(ms, fn)` is for what happens on its own (the analysis arriving).

### Checks, all passing at handover

| Command | From | Covers |
| --- | --- | --- |
| `node --test docs/design/ledge/v1-revision-loop.check.mjs` | repo root | The rules (45) |
| `node docs/design/ledge/v1-revision-lab.smoke.cjs` | repo root | The lab against a stub DOM: onboarding by hand and for a thriving, a drifting and a strained user to an Active first action; sign-in; a full day; every preset; action 20; the soft offer, the paywall on One more today, away and back to Return, a purchase, the sealed letter and action 6; the waiting blocks; the upgrade; a one-shot holder and a subscriber meeting no paywall; then action 20 through the moment and the opened letter to the next-program screen and a second program's first action, the one-shot holder through Upgrade by either purchase, a lapsed subscriber, the store still loading; then the Me tab: a new account made with an email, there and back from every preset, the three settings and what they change beside the phone, the system prompt raised from the tab, both ways of signing out. No "undefined" on screen |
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

## Slice 6: notifications in full

### Goal

Valentin can see every notification the app will ever send, on the lock screen, for the users
who get them: the daily three as they are now, and the purchase sequence for someone who met the
paywall and did not buy (design §10.3), with what each one opens.

### What is already there

- **The daily three** are `LOOP.notificationPlan`, drawn in the lock screen panel beside the live
  phone. The Me tab's settings change that plan at once.
- **The purchase sequence** is not planned anywhere. The lock screen panel marks where it goes; its
  copy is `R.paywall.reminders`. It counts from the day action 5 was done (design §17, call 13).
- **The offers switch** (`s.offers`) is set at the ask and on the Me tab. Nothing reads it yet: it
  is what allows the sequence.
- **The ask** is offered twice, then never; "Turn on notifications" on the Me tab is the way back.

### Decisions you will meet

- **Where the slice lives:** the plan is a rule, so most of it is `LOOP` with checks. What Valentin
  looks at is lock screens over days, not app screens.
- **What stops the sequence:** a purchase, the offers switch turned off, notifications refused.
- **Two a day at most** (design §17, call 16): what gives way on a day with a morning, an evening
  and an offer.
- **What a tap opens:** Return, or the paywall, and on which variant.

### Design calls made so far that you should keep to

- The main button is pinned in the phone's foot. So is the program screen's free block.
- A "toast" in the spec is a line that rises in place (`noticeR1`). Ledge has no floating toast.
- No dimension, and no dimension colour, in the daily flow or on a quiz question. Dimensions
  appear on Welcome's ring, the intro, Results, the Me tab and the card's back.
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

### Traps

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
- `good-partner/.env.local`, `design-gp/.env.local` and `.vercel/` are gitignored copies. A fresh
  worktree will not have them.

### The loop for each change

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

### Done means

- Every notification has a still on a lock screen, with the day it arrives and what it opens, in
  light and dark.
- In Play it, moving the clock past a purchase reminder shows it arrive, and a purchase or the
  offers switch stops the rest.
- All checks pass, with the same eight expected content failures and no others.
- Committed on `feat/v1-revision`. Deploy only when Calum asks:
  `cd design-gp && npm run build`, then `vercel deploy --prod --yes` from the worktree root.

After that the lab is complete and the work moves to the app, phase by phase (design §15).

## Open with the owner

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
