---
name: v1-revision-lab
description: Handover for the v1 revision lab after its third slice (the paywall and the sealed letter, 2026-12-02; the Today loop and onboarding came first). What exists in Sanity and the design system, how the lab is built and checked, and the brief for the next slice (the end of a program). Read before touching docs/design/ledge/v1-revision-*, the `revision` dataset or studio-gp/scripts/import-revision.ts.
---

# v1 revision lab: handover after slice 3

## What this is for

Valentin (product owner) reviewed the 26 November TestFlight build and changed a great deal. Calum
(developer) wants every change **seen and agreed in a web lab before it is built in the app**,
because feedback on a web page is faster than feedback on a build. So the work order is: content
in the CMS, then the lab slice by slice, then the app.

| Slice | State |
| --- | --- |
| 1. The Today loop | Done, deployed at <https://good-partner-ds.vercel.app/lab/v1-revision> |
| 2. Onboarding | Done, deployed |
| 3. The paywall and the sealed letter | Done and committed. **Not deployed**: the live site shows slices 1 and 2 |
| 4. The end of a program | **Yours** |

Before you start:

1. Pull the notes pinned to the lab (`node design-gp/scripts/feedback.mjs pull v1-revision`) and follow
   `docs/lab-feedback/README.md`. Apply them first. Round 1
   (`docs/superpowers/specs/2026-12-02-v1-revision-feedback-round-1.md`) has one thread, built but still
   open: it is resolved once slice 3 is deployed.
2. Slice 3 was built without Valentin's paywall mockup, `tgp_paywalls.html`, which is not in the repo.
   The anatomy is the paywall doc's table. If the mockup turns up, compare the stills against it.

## Read first, in this order

1. `docs/superpowers/specs/2026-12-01-v1-revision-design.md`: the design. §12 is the end of a
   program, §11 the paywall it hands over to, §8.3 the stage moment it grows from.
2. `docs/product/content/core_loop_architecture_v2.1.md`, section 10: the end-of-program check-in.
3. `docs/product/specs/paywall-and-pricing.md`: screen 4 (Upgrade) and the gating table.
4. `docs/product/specs/feedback.txt`: every decision. **It wins any conflict**, newest item first.
   Items 14, 18 and 25 touch your slice.
5. `docs/superpowers/specs/2026-12-01-v1-revision-data-model.md` §4.6 (ranking), §4.7 (`canStart`) and
   `2026-12-01-v1-revision-traceability.md` §6.1, question 1.
6. `docs/design/ledge/handover.md`: the design system's rules. Program complete is one of the two
   night screens.
7. Then open the lab and play it from Welcome, and skim the three lab files.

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
| `v1-revision-lab.js` | Today: the simulator, the sheets, its stills. And the page itself, the live phone and the click routing. One IIFE |
| `v1-revision-onboarding.js` | Onboarding: `R1_ONBOARDING(K)`, called once by the lab with the shared helpers. Returns the screens, the hands, the panel and the stills |
| `v1-revision-offer.js` | The paywall and the sealed letter: `R1_OFFER(K)`, called once by the lab. Returns the two full screens (`screen(s, d)`), `nextProgram`, and `STORE`, the stand-in prices. The routing and the purchase stay in `v1-revision-lab.js` |
| `v1-revision-loop.js` | The rules as pure functions (`LOOP`). The daily loop (data-model §4); onboarding's: `onboardingSteps`, `leftCount`, `stepTogether`, `setupComplete`, `quizScores`, `rankPrograms`, `programReason`, `startHere`, `strongest`, `analysisAccepts`, `analysisFallback`, `emailOk`; and the paywall's: `paywallVariant`, `paywallBlocks`, `softOfferDue`, `afterPurchase`, `letterOk`. Loaded as a script by the lab and required by Node in its check |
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
- A full screen over Today is `s.ui.screen` (`"paywall"`, `"letter"`, `"sealed"`): `phoneHtml` then
  draws `OFFER.screen(s, d)` and no tab bar. `openPaywall(trigger)` picks the variant (`soft`, `gate`
  or `finished`) and only the gate stamps `flags.paywallSeenOn`. `HANDS.buy` sets the entitlement and
  goes to the letter unless `flags.letterAsked`; `resume()` returns to Today and deals the action
  the purchase was for. `s.letter` holds what was sealed. `s.launch` and `s.offer` (`monthly`,
  `upgrade`, `quotes`) are the panel's switches for what the store and the CMS hold.
- The live phone and the still gallery use the same renderers. Only elements inside `#live` and
  `#panel` act on a click. A one-off effect is a class set through `fx` and cleared after the
  render. `later(ms, fn)` is for what happens on its own (the analysis arriving).

### Checks, all passing at handover

| Command | From | Covers |
| --- | --- | --- |
| `node --test docs/design/ledge/v1-revision-loop.check.mjs` | repo root | The rules (32) |
| `node docs/design/ledge/v1-revision-lab.smoke.cjs` | repo root | The lab against a stub DOM: onboarding by hand and for a thriving, a drifting and a strained user to an Active first action; sign-in; a full day; every preset; action 20; the soft offer, the paywall on One more today, away and back to Return, a purchase, the sealed letter and action 6; the waiting blocks; the upgrade; a one-shot holder and a subscriber meeting no paywall. No "undefined" on screen |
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

## Slice 4: the end of a program

### Goal

Valentin can see what happens at action 20, as stills and in Play it: the program moment, the
sealed letter opened, and what comes next. A subscriber chooses the next program and starts it; a
one-shot holder meets the upgrade, buys, and starts it.

### What is already there

- **Action 20's Done card** shows the full graph with the completion bonus, "20 of 20. You showed
  up the whole way." and "20 actions in N days", above a marked stub. Replace the stub.
- **Today resting on a finished program** (`view.kind === "complete"`) with "Choose your next
  program". `HANDS.stubNext` shows a stub notice to a subscriber and opens the upgrade for everyone
  else. `finished({ ent })` builds that user; the last preset uses it.
- **The upgrade variant**, with `OFFER.nextProgram(s, scores)`: the recommended program and its one
  reason. A purchase there ends on a stub notice in `resume()` and in `HANDS.buy`.
- **The letter** is `s.letter` (`text`, `sealed`). Nothing opens it yet.
- **The envelope and its seal** are `envelopeR1` in `parts.js`.
- An earlier lab, `next-program-lab.html`, drew the next-program screen for the old model. Read it
  for what already shipped; the ranking it uses is replaced by data-model §4.6.

### Decisions you will meet

- **The lab's entitlement is one word** (`s.ent`: free, oneshot, premium, loading), and `oneshot`
  means the current program. Buying the next program on its own needs a list of program ids.
- **`canStart`** (data-model §4.7) is not in `LOOP` yet: the first run is free to start, a later one
  needs `premium` or that program's entitlement.
- **A second run.** `enrol` builds one run. The next one starts from today's scores as its
  baseline, with the finished program's primary in `completedPrimaries`, and a new sequence.
- **The check-in** has three questions and only the first (the state, again) has a defined effect.
  The second and third are not built (design §12).
- **Program complete is a night screen** with the board assembling and confetti in the shipped
  system. The board is gone: the four stage rows, or the graph, take its place. This is a
  once-per-program moment, so it keeps its show.
- **Where the letter opens:** after "20 of 20" and before the check-in. A user who skipped has
  nothing to open.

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
  be undone (the letter). What the main button buys is written under it.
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
   - An animation that starts after load does not advance under `--virtual-time-budget`: a sheet
     opened by such a click is caught mid-rise. Add `#live * { animation: none !important }` to
     the scratch copy to see where things come to rest. Motion itself needs a real browser.
5. Add what you decided or drafted to the lab's "For Valentin" section.

### Done means

- The program moment, the opened letter and each ending (subscriber, one-shot holder, lapsed
  subscriber) have a still, tagged new or changed, and read in light and dark.
- Play it runs action 20 through the moment and the letter to a second program's first action,
  for a subscriber and for a one-shot holder who upgrades, without a dead end or a stub.
- All checks pass, with the same eight expected content failures and no others.
- Committed on `feat/v1-revision`. Deploy only when Calum asks:
  `cd design-gp && npm run build`, then `vercel deploy --prod --yes` from the worktree root.

## After the end of a program

| Slice | Needs |
| --- | --- |
| The Me tab | Design §13. Copy is in `profilePage` (`me.ts`). The "Confirm your email" row for an account made with an email |
| Notifications in full | The daily three are in `LOOP.notificationPlan`. The purchase sequence (design §10.3) is not: the lock screen panel marks where it goes, and its copy is `R.paywall.reminders` |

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
has no button line of its own. None of them blocks slice 4.
