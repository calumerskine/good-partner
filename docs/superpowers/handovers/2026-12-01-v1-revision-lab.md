---
name: v1-revision-lab
description: Handover for the v1 revision lab after its first slice (the Today loop, 2026-12-01). What exists in Sanity and the design system, how the lab is built and checked, and the brief for the next slice (onboarding). Read before touching docs/design/ledge/v1-revision-lab.*, the `revision` dataset or studio-gp/scripts/import-revision.ts.
---

# v1 revision lab: handover after slice 1

## What this is for

Valentin (product owner) reviewed the 26 November TestFlight build and changed a great deal. Calum
(developer) wants every change **seen and agreed in a web lab before it is built in the app**,
because feedback on a web page is faster than feedback on a build. So the work order is: content
in the CMS, then the lab slice by slice, then the app.

The lab is live at <https://good-partner-ds.vercel.app/lab/v1-revision>. Slice 1, the Today loop,
is done. **Your job is slice 2, onboarding.**

Before you start, ask Calum whether Valentin has given feedback on slice 1. If he has, apply it
first: it may change parts the onboarding slice reuses.

## Read first, in this order

1. `docs/superpowers/specs/2026-12-01-v1-revision-design.md`: the design. §7 is onboarding.
2. `docs/product/specs/onboarding-spec.md`: Valentin's spec for your slice. Its copy is final.
3. `docs/product/specs/feedback.txt`: every decision. **It wins any conflict**, newest item first.
   Items 2, 3, 4, 16, 19, 20, 21, 27 are yours.
4. `docs/superpowers/specs/2026-12-01-v1-revision-data-model.md` §4.5 and §4.6: profile key and
   program ranking.
5. `docs/design/ledge/handover.md`: the design system's rules.
6. Then open the lab and play it, and skim `docs/design/ledge/v1-revision-lab.js`.

Nothing under "Open" in a spec gets built as decided. It gets a default the owner can change in
the CMS, and a line in the lab's "For Valentin" section.

## Where the work lives

- Worktree `.claude/worktrees/v1-revision`, branch `feat/v1-revision`, cut from `master`. Four
  commits, nothing pushed. Work there, not in the main checkout.
- The worktree already has what git does not carry: `node_modules` in `good-partner/`,
  `studio-gp/` and `design-gp/`; `good-partner/.env.local` (pointing at `revision`); `.vercel/`.
- The main checkout still holds the original untracked `new_docs/`. `docs/product/` in the
  worktree is the tracked copy. Leave `new_docs/` alone.

## What exists

### Sanity

| Thing | State |
| --- | --- |
| Dataset `production` | Untouched. Installed builds read it. Never write to it |
| Dataset `revision` | A copy of production (export and import; the plan has no dataset copy) with the revision's model and content. Public. The branch's Studio, CLI and app env point at it |
| Schema | Additive. `action.feedbackType`; `program.stages[]` and `reasonInDifficulty`; the `programSequence` type; `v1:` groups on `todayPage` (`loop.ts`), `paywallPage` (`offer.ts`), `profilePage` (`me.ts`); `config.scoreSteps` and `config.formats`; a `setupStep` type. Old fields are kept and deprecated |
| Content | 107 actions match library v4. 8 programs have 4 stages each. 45 sequences, 900 slots, each with backup and alternate. Every `v1:` copy field is filled. No em dash anywhere |
| Not done | **The onboarding step list is not restructured.** `onboardingFlow.steps` still holds the old quiz (rounds of two), and the trial and bridge steps, because the current app needs them until the onboarding build. `setupStep` is a known type with no instance in the flow |

How copy works: **the schema's `initialValue` is the single source.** `copy()`, `lines()`,
`choices()` and `clock()` in `studio-gp/schemaTypes/shared/copy.ts` define a field with the
owner's wording. `scripts/import-revision.ts` walks those definitions and fills whatever is empty
in the dataset; it never overwrites an editor's change. So to add copy: add the field, run the
import, run the export. A line with no source in the specs gets `DRAFT.` at the start of its
description.

### The lab

| File (in `docs/design/ledge/`) | Holds |
| --- | --- |
| `v1-revision-lab.html`, `.css` | The page shell and page furniture only. No app style lives in the lab's CSS |
| `v1-revision-lab.js` | The simulator, the sheets, the still gallery, the page. One IIFE |
| `v1-revision-loop.js` | Data-model §4 as pure functions (`LOOP`): day key, Today's view, position, scores, celebration line, access, swap target, later-today options, notification plan. Loaded as a script by the lab and required by Node in its check |
| `v1-revision-lab-data.js` | **Generated** from `revision`. Never edit it |
| `parts.js`, section "v1 revision parts" | The new shared components. They take copy as arguments |
| `ledge.css`, section "v1 revision" | Their styles, and the six text styles behind `body[data-type="r1"]`, which only the lab sets |

How the lab is put together:

- `newSim()` and `scenario({...})` build a user state. `derive(s)` turns a state into what is on
  screen by calling `LOOP`. `todayBody(s)`, `programBody(s)` and `sheetFor(s)` render it;
  `phoneHtml(s, id, file)` wraps a phone. A screen returns `{ body, foot }`: the body scrolls, the
  foot is pinned above the tab bar.
- The live phone and the still gallery use the same renderers. A still is a scenario frozen in
  one state. Only elements inside `#live` and `#panel` act on a click.
- `HANDS` maps each `data-act` to one state change, then the live phone re-renders whole. A
  one-off effect is a class set through `ui.fx` and cleared after the render.

### Checks, all passing at handover

| Command | From | Covers |
| --- | --- | --- |
| `node --test docs/design/ledge/v1-revision-loop.check.mjs` | repo root | The rules (19) |
| `node docs/design/ledge/v1-revision-lab.smoke.cjs` | repo root | The lab runs against a stub DOM through a full day, every preset, the paywall stub, action 20. No "undefined" on screen |
| `node --test scripts/revision-sources.check.mjs` | `studio-gp/` | The import's parsers |
| `npx tsc --noEmit -p .` and `npx sanity schema validate` | `studio-gp/` | Schema |
| `npm run check:content` | `good-partner/` | The dataset. **8 failures are expected**: they fail on production too and are old fields the revision retires (`deckLabel`, `deckA11yLabel`, `doneTodayBody`, `finaleBookCaption`, three `bridgeStep` fields, `quizMessages`). Anything else is yours |
| `npm run lint`, `npm run check` | `good-partner/` | Unchanged app code: zero warnings, 471 checks |
| `npm run build` | `design-gp/` | The site. It fails on a link between Ledge files that has no route |

## Slice 2: onboarding

### Goal

A user can start the lab at Welcome and arrive on the Today that slice 1 built, and Valentin can
see each of the eleven steps of design §7 as a still.

### What to build

| Step | On screen | Already there to use |
| --- | --- | --- |
| 1. Welcome | New tagline; the background built from the six dimension glyphs | `wfield("icon", ...)` in `screens-v2.js` draws exactly this field. The night screen is `stage(...)` with `stagephone` |
| 2. Setup | Three inputs on one screen; years 0 to 70 and months 0 to 11 steppers; Continue live when all three are set; "N left" top right | `pick()` rows in the lab; `timeStepR1` is the stepper pattern. Copy is in `setupStep.ts` |
| 3. Intro | Unchanged in content | `screens-v2.js`, `quiz-preamble` |
| 4. 13 questions | One plain card each; Continue live on a pick; no auto-advance; the round plate, hand of two and tray go | The 13 questions and their scores are in `revision` |
| 5. Free text | A lined field; Continue once typed, Skip otherwise; no envelope | `.notefield` in `ledge.css` |
| 6. Results | The spider with each starting score printed, **one** Start here marker, the analysis | `spiderR1(..., { scores: true })`. It has no Start here marker yet: add it |
| 7. Program | The program screen in its locked form: the one reason, the meta line, stage 1 open, stages 2 to 4 locked but readable with the intensity word, the free block, "Start this program", "See other programs" | `stageRowR1` takes `locked` and `word`. Copy is in `todayPage.programScreen` |
| 8. Account | Apple, Google, or an email field. No password. The code screen for "Already have an account?" | `btnApple()`, `btnOutline(..., googleG)`, `field()` |
| 9. Today, first time | Done in slice 1 | `newSim()` |
| 10. Notification time | Done in slice 1 | The `ask` sheet |
| 11. Soft offer | A stub in slice 1 | Leave it a stub; it is the paywall slice |

Rules to add to `v1-revision-loop.js`, each with checks:

- **The count.** "N left" from Setup (15) to the last question (1), hidden on the free text. One
  function over the flattened step list.
- **Scoring.** Port `good-partner/src/utils/scoring/calculate-scores.ts` as it is (its check is
  beside it). Do not invent a formula.
- **Ranking and the reason.** Data-model §4.6. A strained user is offered programs 2 and 7 and
  the reason is the program's `reasonInDifficulty`. Everyone else is ranked by their lowest score
  on each program's primary dimension, ties by the supporting dimension then program number, and
  the reason is `programScreen.scoreReason`. The reason never cites a dimension the program does
  not work on. The existing `match-program.ts` is the **old** rule; do not port it.
- **Start here** always sits on the recommended program's primary dimension.

### Decisions you will meet

- **Where the onboarding copy lives.** The specs' copy for Welcome, Intro, Results, Account and
  the sign-in screens has no `v1:` field yet. Do not edit `onboardingFlow.steps`. Recommended: a
  `v1:` group on `onboardingFlow` holding one object per step, written with `copy()` like the
  pages, registered in the import's `copyDefs`, added to the export and to
  `content-revision.mjs`. It is additive, so the old app keeps working.
- **The 13 questions in the export.** They sit in six round steps plus a blind-spot step. The
  export should flatten them to thirteen cards in order, and carry the three setup questions'
  option values (`living_situation`, `relationship_state`, `relationship_age_months`).
- **The analysis.** It is model-written in the app and no prompt exists. In the lab, show a
  skeleton, then a canned analysis per state that follows the spec's rules (two or three
  sentences, under 60 words, opens with the reason for the program, names a strength first, no
  score numbers, no em dash), and a control that forces the fallback sentence. Mark the canned
  text as a lab stand-in.
- **One sim or two.** The simulator should start at Welcome and hand over to Today on "Start this
  program" plus the account step, with the answers deciding the program and profile. The lab's
  JS is one IIFE; putting onboarding in a second file means exposing the shared helpers first.
  Your call.
- **Motion.** The question swap is a plain cross-slide at the short duration: it is seen thirteen
  times in a row. Reward motion stays where something is earned: the spider drawing on Results,
  the card being dealt on arrival at Today.

### Design calls made in slice 1 that you should keep to

- The main button is pinned in the phone's foot. The spec's sketch puts it under the card, where
  it fell below the fold.
- A "toast" in the spec is a line that rises in place (`noticeR1`). Ledge has no floating toast.
- No dimension, and no dimension colour, on anything in the daily flow. The card's corner figure
  is lavender. Dimensions appear on Results, the Me tab and the card's back.
- "Conversation" reads "Together" on the meta row.
- Intensity is three bars. The word appears only on the onboarding form of the program screen,
  which is yours.
- Pick the visual direction yourself. Ask Calum only about facts he holds.

### Traps

- `body[data-dir="v2"] .ledge.static.hue-gray > .face` repaints a static grey piece as a white
  card. A navy piece that must not press cannot use `.static`. The closed card is a plain `div`
  for this reason.
- A flip card is as tall as its taller face. Keep the back short or the front gets a blank band.
- `sync-ledge.mjs` rewrites links between Ledge files and fails the build on one with no route.
  Any new page needs an entry in `design-gp/src/content.json`.
- The import refuses `production`. Leave it that way.
- `good-partner/.env.local` and `.vercel/` are gitignored copies. A fresh worktree will not have
  them.

### The loop for each change

1. Schema field (if copy), then from `studio-gp/`:
   `APPLY=1 npx sanity exec scripts/import-revision.ts --with-user-token`, then
   `node scripts/export-lab-data.mjs`.
2. Rule in `v1-revision-loop.js` with a check; screen in the lab with a still in the gallery.
3. Run the checks in the table above. Extend the smoke run to walk your flow.
4. **Look at it.** Headless Chrome writes a PNG you can read:
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1720,13000 --virtual-time-budget=5000 --screenshot=out.png "file://$PWD/docs/design/ledge/v1-revision-lab.html"`,
   then crop with `sips -c <height> <width> --cropOffset <y> <x>`. Add `#dark` for the dark theme.
   The smoke run cannot see a layout bug; three of slice 1's were only caught this way.
5. Add what you decided or drafted to the lab's "For Valentin" section.

### Done means

- Every step of §7 has a still, tagged new or changed, in light and dark.
- Play it runs from Welcome to an Active first action without a dead end, for a thriving, a
  drifting and a strained user, and the program and profile follow the answers.
- All checks pass, with the same eight expected content failures and no others.
- Committed on `feat/v1-revision`. Deploy only when Calum asks:
  `cd design-gp && npm run build`, then `vercel deploy --prod --yes` from the worktree root.

## After onboarding

| Slice | Needs |
| --- | --- |
| Paywall: five variants, the sealed letter | Valentin's mockup `tgp_paywalls.html` is not in the repo. Ask for it. Copy is in `paywallPage` (`offer.ts`). Routing is already playable through the stub |
| The end of a program | Design §12. The stub is on action 20's Done card |
| The Me tab | Design §13. Copy is in `profilePage` (`me.ts`) |
| Notifications in full | The daily three are in `LOOP.notificationPlan`. The purchase sequence (design §10.3) is not |

## Open with the owner

The lab's "For Valentin" section lists slice 1's calls and draft lines. Traceability §6 lists the
rest. None of them blocks slice 2.
