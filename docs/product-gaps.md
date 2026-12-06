---
name: product-gaps
description: Gaps in the product offering found on 2026-11-25 (scores that never move, the day-20 dead end, missing Curiosity content, answers collected and unused) plus the features proposed alongside. Read when planning what to build after the Ledge v2 polish, or before changing programs, matching or the quiz.
---

# Product gaps (2026-11-25)

Found while reviewing the onboarding quiz and the Today screen against the live Sanity content
(`vc59pevj` / `production`: 2 programs, 140 actions) and the app code on `feat/ledge-v2`. Each item
says what is true today and where to see it. Nothing here is fixed yet. Build and infra to-dos stay
in `docs/status.md`; this file is about the offering.

Tick an item when it ships, and say how in one line.

**After the v1 app build (2026-12-06, `feat/v1-app`, local only).** The rebuild changed several of
the answers below; the items keep their 2026-11 wording as history. What is true now:
- Scores move from completions, not check-ins: each dimension is its baseline plus a step per
  action done in it, plus a bonus per completed program whose primary it is, and never goes down
  (`utils/loop/scores.ts`). The weekly check-in and the side deck are gone, and so are their tables
  (`user_check_ins`, `user_extra_completions`, dropped in `20261205000001_v1_revision.sql`).
- Weeks became stages: four stages of five actions, a moment at actions 5, 10 and 15 and the
  program moment at 20. One or two actions a day, no fixed calendar (D4's question is answered by
  stages, not weeks).
- D3 is closed: action 20 has its own Feedback, and the end steps open when it closes
  (`components/today/today-region.tsx`).
- The quiz is 13 question cards and one free-text question in a flat list (`docs/flows.md` §1);
  the six rounds of D5 are not in the v1 app.

## A. The promise the app cannot keep yet

- [x] **A1. Scores never change.** *Done 2026-11-26 on `feat/inner-app`: a two-question weekly check-in (days 5, 10, 15 on Today, week 4 after the finale, a skipped week on the board) scores the week's focus dimension with the onboarding function, blind-spot penalty included, into `user_check_ins`; the result is always shown against day 1 and Profile's spider draws the day-1 polygon as a dashed ghost under "now". The finale's baseline-to-now morph is not built.* `profiles.dimension_scores` is written once, by
      `saveOnboardingResults` (`good-partner/src/utils/supabase/api/onboarding.ts`). Nothing writes it
      again. The finale's CTA is "See how you've changed" and the motion spec draws the spider "from
      baseline to now", but there is no "now". A self-improvement app with no measured improvement.
      *Direction:* a short check-in at each week's end that re-asks the week's focus dimension
      (the retired onboarding lab's variation 4, in git history: two cards per dimension and the bar moves), or a re-take at program end. Needs a baseline kept beside the
      current scores.
- [x] **A2. Day 20 is a dead end.** *Done 2026-11-26: Today's finished-program footer ("Choose your next program", after the finale) opens "Your next program", a filtered choice that enrols in the pick; built and checked offline, device pass pending (`docs/release-smoke-checklist.md` §4b).* `enrollInProgram` is only called from onboarding's
      `saveOnboardingAnswers`. After the finale, Today shows the full board and a kept card for good.
      There is no way to choose a next program. Related: Today's `no-program` state has a "Finish the
      quiz" button with no destination (`flows/today.md` open question T1), and the Programs screens
      exist but are unreachable (`docs/status.md`).
- [x] **A3. Too few programs to match against.** *Done 2026-11-25: programs 3 to 8 are published (8 in all). Strained users still have only programs 2 and 7, so a strained user whose weakest is initiative, curiosity or reliability matches at score 0, as does a thriving user whose weakest is resilience; `check:content` prints the coverage table. Still open: content for those four cells (strained-eligible programs on those dimensions, or wider eligibility on existing ones).* Only programs 1 and 2 are published, with
      eligibility `[thriving, drifting]` and `[strained, drifting]`. A thriving user who finishes
      program 1 has no eligible program left; a strained user never had a choice.
      *In progress:* the owner has data for the remaining starting programs; see
      `docs/superpowers/handovers/2026-11-25-program-content-import.md`.
      *Score-0 cells (weakest dimension / state, from `check:content`'s coverage report):*
      initiative / strained, curiosity / strained, reliability / strained, resilience / thriving.
      Each gets a program that has nothing to do with the result.
- [x] **A4. The alternative on results ignores eligibility.** *Done 2026-11-26: results reads `programOffer`, so the alternative is eligible and unlocked.* `results-step.tsx` takes
      `const [best, alternative] = rankedPrograms` and offers `alternative` under "Or start with"
      whatever its `eligible` flag. Today a thriving user is offered, and can choose, "Getting through
      this", which is written for a strained relationship.
- [x] **A5. The match can contradict its own subtitle.** *Done 2026-11-26: the subtitle names both, one or neither of the two lowest dimensions, as the match covers them.* The results subtitle says the program is
      built around the user's two lowest dimensions, but the best match may share only one of them
      (for example lowest Initiative and Curiosity, matched to Presence + Initiative). Only one token
      can then travel to the program card. More programs reduce this; the copy or the ranking still
      needs to handle a partial match.

## B. Content that does not cover what the quiz measures

- [x] **B1. Curiosity has no content.** *Done 2026-11-25: 20 Curiosity actions; programs 5 and 8 are Curiosity-primary.* The quiz scores it with two questions, but no action has
      `primaryDimensionTag == "curiosity"` (presence 36, initiative 33, expression 28, reliability 28,
      resilience 15, curiosity 0) and neither program has it as primary or supporting.
- [~] **B2. Living situation is collected and ignored.** It is saved to the profile and shown on
      Profile, but programs are fixed action lists and nothing reads `livingSituationTags`. 33 actions
      are tagged `cohabitants`; none are tagged `ldr` or `separated`. Four of program 1's first five
      days are cohabitants-only ("Phone-free first 10 minutes", "Morning moment", "Device-free meal",
      "Handle one invisible task"), so a long-distance user gets a first week they mostly cannot do.
      *Direction:* per-day alternates by living situation, or separate program variants.
      *Partly done 2026-11-26: the swap is built (`assignSwaps` at enrolment writes `user_programs.swaps`, the card, the board and tomorrow's card deal the sibling, the back says why; `check:content` prints the coverage table). Program 1 still has 7 long-distance and 5 living-apart days with no Presence sibling (programs 3 and 6 a few more), and those stay as authored: a content job. Retaking the quiz does not re-assign swaps yet.*
- [x] **B3. Action tags are authored and unused.** *Done 2026-11-26: the card's front shows minutes, moment and effort (`momentTag`, `intensityLevel`); the back shows "From {source}" and the kept-day sheet the full citations (`sources`); `livingSituationTags` drive the swap and the side deck's pool, which also filters on `relationshipStateTags`.* `relationshipStateTags`, `momentTag` and
      `intensityLevel` are fetched with every action and never used to choose, filter or label one.
      `sources` (present on all 140) is fetched and never shown.
- [~] **B4. 101 of 140 actions are in no program.** *2026-11-26: the side deck draws up to three extras a day from the published actions that fit the player and are not in the current program (`user_extra_completions`; never counted toward the days or the streak), so the unused ones now surface. 2026-11-25: the import deleted the 99 old actions in no program and published the v4 library of 107; the 8 programs deal 91 of them, so 16 are in none.* The two programs use 39 distinct actions. The rest
      are published and invisible.
- [x] **B5. `unlockCondition` is free text nobody reads.** *Done 2026-11-26: locks are the typed `minCompletedPrograms` and `nextPrograms`; the free text is now an internal note.* Program 2's still says "tension or crisis",
      the retired vocabulary.

## C. Answers the quiz asks for and drops

- [x] **C1. The open-text answer is never used.** *Built (2026-11-26), pending the device check
      and the owner actions in `docs/status.md`.* The open-text question is now an optional note the
      player seals in an envelope. It is stored in `profiles.onboarding_note` (with `onboarding_note_at`
      and `onboarding_note_opened_at`) and comes back, sealed, on the finale of the first completed
      program, where only a press opens it. It never reaches a notification, share image or log.
      Was: stored on the device and used nowhere.
- [x] **C2. "How long have you been together" is never saved.** *Done 2026-11-26: `saveOnboardingResults` writes `profiles.relationship_age_months`; Profile's identity card shows "{living situation} · {n} years".* `relationship_age_months` is asked as
      a typed number of months and is not in `saveOnboardingResults`.
- [x] **C3. The blind spot is saved and never shown again.** *Done 2026-11-26: Profile has a "Your blind spot" section that names the dimension the player picked beside their lowest score (differ and match wordings).* `profiles.blindspot_dimension` feeds the
      score penalty and nothing else.

## D. The daily loop

- [x] **D1. Nothing to do once the day is kept.** *Done 2026-11-26: the done state gains tomorrow's card face down, the check-in offer on week days and the side deck; the Board piece pans to the board, which holds each week's theme, future weeks previewed and the diary.* The done state is the masthead, a kept card and the
      history list. See "Proposed features" below.
- [x] **D2. The reflection is a dead end.** *Done 2026-11-26: an optional line (140 characters, `user_action_completions.note`) on any kept day, written in the kept-day sheet; Profile's "How it's felt" counts the three words and the lines written, never their text.* One of three words is stored per kept day and shown only
      in the kept-day sheet. There is no free-text note and nothing is done with the pattern.
- [x] **D3. Day 20 skips the day's own celebration.** *Done in the v1 app build (2026-12-06): action 20's Feedback closes into the end steps.* The trigger emits only `program_complete` on the
      last day: no `action_complete`, so no "How did that feel?" for day 20 (`docs/status.md`, "Known
      asymmetry").
- [ ] **D4. A "week" is five kept days, not a calendar week.** One action per calendar day, five per
      week, no rest days and no catch-up. Decide whether "Week 2" should mean anything on a calendar,
      and what a missed day costs beyond the streak.
- [x] **D5. The quiz is 17 identical draws.** *Built (2026-11-26), pending the device check and the
      Sanity re-author in `docs/status.md`.* The scored middle is six rounds (a plate, a hand of two
      cards, a token flown into a tray that replaced the progress bar), the open text is the sealed
      note, and the tray's tokens become the score rows on results. Flow sheet:
      `docs/design/ledge/feel/flows/onboarding.md` 4.4.9 to 4.5. Of the lab's variations, 1 and 3
      shipped; 2's spread and table screens and 4 did not (the months answer, C2, is still unsaved).

## E. Content hygiene (found on the way)

- [x] **E1. Action `_id`s follow three patterns:** *Done 2026-11-25: all are `action-<actionId>`.* `action-<slug>`, bare `<slug>`, and one UUID
      (`morning-moment`). The app matches on the `actionId` field, so nothing breaks, but imports
      must not create a second document for an existing `actionId`.
- [x] **E2. One invalid tag:** *Done 2026-11-25: the living-situation and relationship-state tags are arrays now, so two values are valid.* `eye-contact-check-in` has `livingSituationTag: "cohabitants|separated"`,
      which is not a schema value.
- [~] **E3. Local content snapshots are stale.** *2026-11-25: the source of truth is now `studio-gp/data/library-v4.json`; the three old files in `good-partner/data/` still need deleting.* `good-partner/data/actions.ndjson` holds 80 actions in
      an old shape (`text` instead of `title` + `description`); the dataset has 140.

## Proposed features (not gaps)

Raised with the gaps above; none is designed yet.

| Feature | What it is | Leans on |
| --- | --- | --- |
| Tomorrow, face down | After the day is kept, the next card sits on the deck showing only its dimension, minutes and moment, so the user can plan | Existing action fields |
| The kept card as a journal entry | An optional one-line note beside the three reflection words; the source shown on the card back | D2, B3; a `note` column on completions |
| A side deck | "Draw another" from the unused library, filtered by living situation, moment and time. Never counts toward the day or the streak | B2, B3, B4 |
| The board as a place | Reachable from Today: each week's theme and outcome, upcoming weeks previewed, kept days as a diary | Week `theme` and `outcome` already authored |
| Weekly check-in | Two cards on the week's focus dimension; the score moves | A1; the retired onboarding lab's variation 4 |
| Next program | A way to choose and enrol in another program after day 20 | A2, A3 |

## Suggested order

1. Import the remaining programs and actions (A3, B1, E1 to E3). Unblocks matching and the next-program flow.
2. Quiz rounds (D5, C1 built; C2 still to do).
3. ~~Next-program enrolment with an eligibility-aware alternative (A2, A4, A5).~~ Built 2026-11-26; device pass pending.
4. Check-ins and moving scores (A1), then the done-state features (D1, D2).
5. Living-situation handling (B2), once the new content shows how variants are authored.
