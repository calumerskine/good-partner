---
name: program-content-import-handover
description: Handover for importing the remaining starting programs and the new actions into Sanity beside programs 1 and 2. Read when picking up the content import, adding or changing a program or action document, or checking what program matching needs from content.
---

# Importing the remaining programs and actions (handover, 2026-11-25)

## The job

The owner has fresh data for the rest of the starting programs and many more actions. Get it into
the Sanity dataset beside the current set so that every quiz outcome has a suitable program, without
breaking the two programs that work today.

**Done means:**

1. Every new program and action is a published document in `vc59pevj` / `production`.
2. `npm run check:content` and `npm run check` pass (from `good-partner/`).
3. The coverage report from `check:content` (see "Matching" below) has no empty cell, or each empty cell is reported to the owner.
4. The three hygiene items in "Existing data to clean" are fixed.
5. `docs/product-gaps.md` items A3, B1, E1, E2, E3 are ticked or updated, and `docs/status.md` no
   longer says only programs 1 and 2 are published.

**Not this job:** next-program enrolment, filtering actions by living situation, the quiz redesign,
or any app code beyond what a content invariant forces. Those are in `docs/product-gaps.md`. If the
new data implies one of them (for example it has per-living-situation variants of a day), stop and
report rather than build it.

## Ask the owner first

The data is not in the repo yet. Before writing anything, get:

- **Where the files are and what shape they take.** The last hand-off was a CSV with the columns
  `Dimension, Old Category, Action Title, Living Sit., Rel. State, Moment, Intensity, Description,
  Why it matters, Sources` (`good-partner/data/missing_actions_details.csv`, 35 rows), so expect
  something similar. Programs last arrived as NDJSON (`good-partner/data/programs_1,2.ndjson`).
- **Whether the new data replaces or extends programs 1 and 2.** Default: leave both exactly as
  they are and add the rest.
- **How many programs there are in total.** The schema caps `programId` at 8.
- **Whether estimated minutes are included.** The app shows them on every card; all 140 current
  actions have one.

## What is live today

Queried 2026-11-25, published perspective, no drafts in the dataset.

| | |
| --- | --- |
| Programs | 2: `program-1` "Showing up fully" (presence + initiative, `[thriving, drifting]`), `program-2` "Getting through this" (resilience + presence, `[strained, drifting]`) |
| Shape | 4 weeks × 5 actions each = 20 days |
| Actions | 140. By dimension: presence 36, initiative 33, expression 28, reliability 28, resilience 15, **curiosity 0** |
| In a program | 39 distinct actions (`be-fully-there-for-one-hard-conversation` is in both) |
| Living situation tags | `all` 106, `cohabitants` 33, `ldr` 0, `separated` 0, one invalid |
| Relationship state tags | `all` 118, `drifting` 18, `thriving` 3, `strained` 1 |

Backups from 2026-11-24 are in `.backup-sanity/`. Take a new one before the first write:
`cd studio-gp && npx sanity dataset export production ../.backup-sanity/<date>-pre-import.tar.gz`.

## Document shapes

Schemas are local-first: `studio-gp/schemaTypes/program/program.ts` and `action/action.ts`. A schema
edit needs `npx sanity schema deploy` from `studio-gp/`. The app's types are in
`good-partner/src/utils/sanity/types/`, its queries in `queries/programs.ts` and `queries/action.ts`.

**Action.** Required for the app to render a day: `actionId`, `title`, `description`. Used on the
card: `estimatedMinutes` (integer 1 to 120), `rationale` (the card's back; current ones run to about
250 characters), `primaryDimensionTag`. Stored but not yet read by the app: `sources`,
`livingSituationTag` (`cohabitants | separated | ldr | all`), `relationshipStateTag`
(`thriving | drifting | strained | all`), `momentTag` (`solo | presence | conversation | all`),
`intensityLevel` (`easy | moderate | vulnerable`). Import the tags faithfully anyway: the gaps list
plans to use them. Each tag takes **one** value from its list.

**Program.** `programId` (integer, 1 to 8), `name`, `primaryDimension`, `supportingDimension`,
`eligibilityCriteria` (array of `thriving | drifting | strained`; empty means eligible for everyone),
`unlockCondition` (free text the app never reads), and `weeks[]`, each with a `_key`, `weekNumber`,
`theme`, `outcome`, `focusDimension`, `intensityTarget`, internal `primaryFocus` / `supportingFocus`,
and `actions`.

`weeks[].actions` is an array of **strings, not references**, each `action-<actionId>`. The app
strips the `action-` prefix and looks the action up by its `actionId` field
(`good-partner/src/utils/program/compute-day.ts`). Sanity will not stop you saving a string that
matches nothing; `check:content` will.

## Invariants the content must hold

These are what `good-partner/scripts/content.check.mjs` asserts, plus what the app assumes.

- **Exactly 5 actions in every week.** `computeCurrentDayInfo` hardcodes five days a week; a short
  week strands a day with no action. `total_days` is stored as `weeks.length * 5` at enrolment.
- **Every `action-<id>` in a week resolves** to a published action with that `actionId`.
- **Every week has a `theme`.** It heads Today's week caption.
- **Each program's day-1 action has a title and a description.**
- `primaryDimension` and `supportingDimension` are ids from `config.dimensions` (the six, lower case).
- Eligibility and state tags use only `thriving / drifting / strained` (plus `all` on actions).
  Never `healthy / tension / crisis`.
- **One document per `actionId`.** The action query takes `[0]`, so a duplicate makes the app pick
  one arbitrarily. Check before creating:
  `count(*[_type == "action" && actionId == $id])` must be 0 for a new action, 1 for an update.
- **Do not renumber programs 1 and 2.** `programId` is the key in Supabase (`user_programs.program_id`,
  `user_action_completions.program_id`, both `smallint`) and in the device's last-dealt cache.

## Existing data to clean

- **Action `_id`s follow three patterns:** `action-<slug>` (most), bare `<slug>` (for example
  `device-free-meal`, `phone-free-first-10-minutes`), and one UUID (`morning-moment`). Nothing
  breaks, because lookups use `actionId`. New actions should be `action-<actionId>`. Normalising the
  old ones means create-then-delete per document; do it in the same pass only if the owner wants it.
- **`eye-contact-check-in`** has `livingSituationTag: "cohabitants|separated"`. Pick one valid value
  with the owner, or raise the two-values case as a schema question.
- **Program 2's `unlockCondition`** still reads "Gated: only shown when relationship state is tension
  or crisis". Reword to the current vocabulary or clear it.
- **Local snapshots are stale:** `good-partner/data/actions.ndjson` (80 actions, an old shape with
  `text` in place of `title` and `description`) and `programs_1,2.ndjson`. After the import, replace
  them with a fresh export or delete them, and say which in `docs/status.md`.

## Matching: what the new set has to cover

`rankPrograms` (`good-partner/src/utils/scoring/match-program.ts`, covered by `match-program.check.mjs`)
scores each program: **+2** if its primary dimension is the user's weakest, **+1** if its supporting
dimension is the weakest, **+1** if its primary is the second weakest, **−10** if the user's
relationship state is not in its eligibility list. Ties keep `programId` order. The results step shows
the top program and the second as "Or start with".

After the import, read the coverage table that `npm run check:content` prints: for each weakest
dimension and each relationship state, the top-ranked eligible program and its score. It never
fails the run; it also lists the score-0 cells and the programs with no transition out. Give it to the owner.

A cell with no eligible program, or a top score of 0, is a user who gets a program that has nothing
to do with their result. Curiosity is the known hole today. Two related faults are in the gaps list
and are **not** yours to fix here, but the table will show how often they bite: the alternative
ignores eligibility (A4), and the results subtitle claims both lowest dimensions (A5). Both were
fixed on 2026-11-26 by the next-program work.

## How to do the write

Suggested, not required:

- An idempotent script beside `studio-gp/scripts/backfill-content.ts`, run with
  `npx sanity exec scripts/<name>.ts --with-user-token`. Deterministic ids (`action-<actionId>`,
  `program-<n>`), `createIfNotExists` for new documents, and an explicit, logged patch for any
  existing one. Give it a dry-run mode that prints creates, updates and skips, and show the owner
  that output before the real run.
- Validate the input before any write: tag values against the lists above, every week at five
  actions, every referenced action present in the input or the dataset, no duplicate `actionId`.
- Generate each week's `_key` once and keep it stable across re-runs.
- Publish in one transaction per program, actions first, so the app never sees a program whose
  actions are missing.
- The Sanity MCP tools (`create_documents`, `patch_documents`, `publish_documents`) work for a
  handful of fixes; for a hundred documents a script is easier to review and re-run.

**Credentials.** Use the CLI's user token as above. Never put a token in a file: the old write token
that leaked into git history is still awaiting rotation (`docs/status.md`).

## Verify

1. `cd good-partner && npm run check:content` (needs network and `.env.local`). It reports every
   failure in one run and ends with a count of programs, actions and questions.
2. `npm run check`, `npm run typecheck`, `npm run lint`. All three were clean on 2026-11-24 (224 checks); they were not re-run for this handover.
3. In the app (dev build or the UI gallery): take the quiz with answers that make Curiosity lowest
   and confirm a Curiosity program is offered; confirm Today deals day 1 of one new program. The app
   reads the published perspective through the CDN, so allow a minute after publishing.
4. Read the coverage report and give it to the owner.

## Pointers

- Gaps this unblocks and the ones it does not: `docs/product-gaps.md`.
- The six flows and what guards each: `docs/flows.md`. Commands: `docs/commands.md`.
- The earlier seeding work, for conventions: `docs/superpowers/plans/2026-09-27-cms-completeness-and-capture-states.md`.
- The quiz redesign that re-sections `onboardingFlow` (do not touch that document here): the spec
  `docs/superpowers/specs/2026-11-25-onboarding-rounds-and-note-design.md`. It has since been built
  (the lab page is retired); the owner runs the re-author script, see `docs/status.md`.
