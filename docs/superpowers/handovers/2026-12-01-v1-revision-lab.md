---
name: v1-revision-lab
description: Handover for the v1 revision lab after its second slice (onboarding, 2026-12-01; the Today loop was the first). What exists in Sanity and the design system, how the lab is built and checked, and the brief for the next slice (the paywall and the sealed letter). Read before touching docs/design/ledge/v1-revision-*, the `revision` dataset or studio-gp/scripts/import-revision.ts.
---

# v1 revision lab: handover after slice 2

## What this is for

Valentin (product owner) reviewed the 26 November TestFlight build and changed a great deal. Calum
(developer) wants every change **seen and agreed in a web lab before it is built in the app**,
because feedback on a web page is faster than feedback on a build. So the work order is: content
in the CMS, then the lab slice by slice, then the app.

| Slice | State |
| --- | --- |
| 1. The Today loop | Done, deployed at <https://good-partner-ds.vercel.app/lab/v1-revision> |
| 2. Onboarding | Done and committed. **Not deployed**: the live site still shows slice 1 only |
| 3. The paywall and the sealed letter | **Yours** |

Before you start, ask Calum two things:

1. Has Valentin given feedback on slice 1 or 2? Since 2 December he pins it to the lab itself: pull it
   (`node design-gp/scripts/feedback.mjs pull v1-revision`) and follow `docs/lab-feedback/README.md`.
   Apply it first.
2. Is Valentin's paywall mockup, `tgp_paywalls.html`, available? It is not in the repo and the
   paywall spec leans on it for the anatomy.

## Read first, in this order

1. `docs/superpowers/specs/2026-12-01-v1-revision-design.md`: the design. §11 is the paywall,
   §8.5 the locked card, §10.3 the users who do not pay.
2. `docs/product/specs/paywall-and-pricing.md`: Valentin's spec for your slice. Its copy is final.
3. `docs/product/specs/onboarding-spec.md`, "Stage 1, the paywall and the sealed letter" and
   "Users who don't pay".
4. `docs/product/specs/feedback.txt`: every decision. **It wins any conflict**, newest item first.
   Items 17, 18, 23, 24 and 26 are yours.
5. `docs/superpowers/specs/2026-12-01-v1-revision-data-model.md` §4.7 (access) and
   `2026-12-01-v1-revision-traceability.md` §6.1 (what the owner must decide before the paywall).
6. `docs/design/ledge/handover.md`: the design system's rules.
7. Then open the lab and play it from Welcome, and skim the two lab files.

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
| `v1-revision-loop.js` | The rules as pure functions (`LOOP`). The daily loop (data-model §4), and onboarding's: `onboardingSteps`, `leftCount`, `stepTogether`, `setupComplete`, `quizScores`, `rankPrograms`, `programReason`, `startHere`, `strongest`, `analysisAccepts`, `analysisFallback`, `emailOk`. Loaded as a script by the lab and required by Node in its check |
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
- The live phone and the still gallery use the same renderers. Only elements inside `#live` and
  `#panel` act on a click. A one-off effect is a class set through `fx` and cleared after the
  render. `later(ms, fn)` is for what happens on its own (the analysis arriving).

### Checks, all passing at handover

| Command | From | Covers |
| --- | --- | --- |
| `node --test docs/design/ledge/v1-revision-loop.check.mjs` | repo root | The rules (28) |
| `node docs/design/ledge/v1-revision-lab.smoke.cjs` | repo root | The lab against a stub DOM: onboarding by hand and for a thriving, a drifting and a strained user to an Active first action; sign-in; a full day; every preset; the paywall stub; action 20. No "undefined" on screen |
| `node --test scripts/revision-sources.check.mjs` | `studio-gp/` | The import's parsers |
| `npx tsc --noEmit -p .` and `npx sanity schema validate` | `studio-gp/` | Schema |
| `npm run check:content` | `good-partner/` | The dataset, now with the onboarding copy and the shape of the quiz. **8 failures are expected**: they fail on production too and are old fields the revision retires (`deckLabel`, `deckA11yLabel`, `doneTodayBody`, `finaleBookCaption`, three `bridgeStep` fields, `quizMessages`). Anything else is yours |
| `npm run lint`, `npm run check` | `good-partner/` | Unchanged app code: zero warnings, 471 checks |
| `npm run build` | `design-gp/` | The site. It fails on a link between Ledge files that has no route |
| `npm run check`, `npm run typecheck` | `design-gp/` | The feedback record, its retry and the digest (13); the route and store types |

## Slice 3: the paywall and the sealed letter

### Goal

Valentin can see each of the five paywall variants and the sealed letter as stills, and in Play it
a free user meets the soft offer after action 1, the paywall at action 6 and the return screen the
day after, with a purchase leading through the sealed letter to the next action.

### What is already there

- **Routing is playable.** `openPaywall()` picks `launch` or `standard` the first time and
  `return` on a later day; `afterFeedback()` raises the soft offer once after action 1; the
  locked card and One more today after action 5 both open it; `HANDS.buy` sets the entitlement.
  The sheet they open is a marked stub (`sheetFor`, `u.sheet === "paywall"`). Replace the stub.
- **Copy** is in `R.paywall` (`body`, `variants`, `sealedLetter`, `reminders`), from
  `paywallPage`'s `v1:` group (`offer.ts`).
- **Access** is `LOOP.resolveAccess`. The lab's Access pills switch the entitlement.
- **The envelope and the note card** are in `ledge.css` (`.envelope`, `.notecard`), from the old
  quiz. `envelopeV2` and `noteCard` are in `screens-v2.js`, which the lab does not load: move them
  to `parts.js` the way `wfield` was moved in slice 2.

### Decisions you will meet

- **Screen or sheet.** The design calls it `PaywallScreen`; the stub is a sheet. A full screen
  with its own close is closer to the spec.
- **Prices.** They are never in the app or the CMS: copy carries `{annual}`, `{oneShot}`,
  `{standardAnnual}` and the store fills them. The lab needs stand-in prices (the spec's own
  figures), marked as stand-ins, and a control for launch against standard pricing (`s.launch`).
- **Blocks that render only when their content exists** (design §11.3): quotes, "See other
  options" (needs a monthly package), the upgrade maths box. Give the panel a control for each.
- **The upgrade variant** is reached only after a finished program. Action 20's Done card has
  the stub.
- **The sealed letter** comes once, right after any purchase, before the next action: "Seal it"
  or "Skip". This is a once-per-purchase moment, so the envelope keeps its show.
- **The purchase reminders** (design §10.3, FB 26) are notifications, not the paywall. They are
  the notifications slice unless they turn out to be cheap to add to `LOOP.notificationPlan`.

### Design calls made so far that you should keep to

- The main button is pinned in the phone's foot. So is the program screen's free block.
- A "toast" in the spec is a line that rises in place (`noticeR1`). Ledge has no floating toast.
- No dimension, and no dimension colour, in the daily flow or on a quiz question. Dimensions
  appear on Welcome's field, the intro, Results, the Me tab and the card's back.
- "Conversation" reads "Together" on the meta row. Intensity is three bars; the word appears only
  on the onboarding form of the program screen.
- One reason per recommendation, and it only claims "the most room to grow" where that is true.
- Motion seen many times in a row is short and plain (the question swap). Reward motion stays
  where something is earned: the graph drawing, the card being dealt, and for you the seal.
- Pick the visual direction yourself. Ask Calum only about facts he holds.

### Traps

- `body[data-dir="v2"] .ledge.static.hue-gray > .face` repaints a static grey piece as a white
  card. A navy piece that must not press cannot use `.static`.
- A flip card is as tall as its taller face. Keep the back short or the front gets a blank band.
- `sync-ledge.mjs` rewrites links between Ledge files and fails the build on one with no route.
  Any new page needs an entry in `design-gp/src/content.json`. A new script file needs nothing.
- The import refuses `production`. Leave it that way.
- Typing in the live phone must not re-render it (the caret is lost). `ONB.onInput` moves the
  state and the one button that depends on it. Do the same for the sealed letter's field.
- `check:content` fails on a retired word in any `v1:` copy: `kept`, `streak`, `diary`,
  `journal`, "Day N". Read your drafts for them before the import.
- `good-partner/.env.local` and `.vercel/` are gitignored copies. A fresh worktree will not have
  them.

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
   - To shoot the live phone in a state, append a script to the scratch copy that clicks
     `#live [data-act="…"]` or `#panel [data-act="…"]` elements.
   - An animation that starts after load does not advance under `--virtual-time-budget`: a sheet
     opened by such a click is caught mid-rise. Add `#live * { animation: none !important }` to
     the scratch copy to see where things come to rest.
5. Add what you decided or drafted to the lab's "For Valentin" section.

### Done means

- Each of the five variants and the sealed letter has a still, tagged new or changed, in light
  and dark.
- Play it runs a free user from action 1's soft offer to the paywall at action 6, away and back
  to the return screen, and through a purchase and the sealed letter to action 6, without a dead
  end. A one-shot holder and a subscriber never meet a paywall they should not.
- All checks pass, with the same eight expected content failures and no others.
- Committed on `feat/v1-revision`. Deploy only when Calum asks:
  `cd design-gp && npm run build`, then `vercel deploy --prod --yes` from the worktree root.

## After the paywall

| Slice | Needs |
| --- | --- |
| The end of a program | Design §12. The stub is on action 20's Done card. The sealed letter opens here |
| The Me tab | Design §13. Copy is in `profilePage` (`me.ts`). The "Confirm your email" row for an account made with an email |
| Notifications in full | The daily three are in `LOOP.notificationPlan`. The purchase sequence (design §10.3) is not |

## Open with the owner

The lab's "For Valentin" section lists each slice's calls and draft lines; traceability §6 lists
the rest. From slice 2, five are rules and not looks, and worth raising before the onboarding
build: a thriving user whose lowest score is Resilience (no program open to them is built on it);
the blind spot's 15 points, now visible on Results; the reason line on a program that is not the
recommended one; the fallback text for a strained user; and four stage intensities that read Easy
in stage 3 or 4. None of them blocks slice 3.
