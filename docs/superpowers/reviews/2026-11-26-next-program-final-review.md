# Final review: feat/next-program (173563d..d11a431)

Reviewer: final wave (Opus). Read-only. I re-ran `npm run typecheck` (clean) and `npm run check` (224/224) on d11a431. I did not re-run lint, `check:content` or `check:db`; the task reports record them.

### Strengths

- **The core is a small pure function.** `programOffer` (`match-program.ts`) is one filter, one transitions pass and one fallback. It leaves `rankPrograms` scoring alone, so older callers and checks still hold. Every Review Focus case has a named check (`transitions beat overlap`, `p8 locked at 0 completed`, `locked transition falls back`, `nothing left`). The null-field check covers Sanity returning `null` rather than `undefined`.
- **One source of truth for the offer.** The results step, the next-program region, the content check (availability guard and coverage report) and the capture fixtures all call the same `programOffer(rankPrograms(...))`. The gallery's fixture cases are asserted against that function (`capture-fixtures.check.mjs`), so the screenshots cannot drift from their labels.
- **The content guards point the right way.** Locks are checked for reachability. Dangling `nextPrograms` refs are named from the raw `_ref` (R1). The per-state availability guard is what makes Decision 7 safe.
- **The 23505 narrowing is correct and well explained.** `isAlreadyActive` (`onboarding.ts:96`) matches the index name that PostgREST puts in `message`. `user_programs_once` now surfaces as a real failure, not as "already enrolled".
- **Retry safety (Review Focus 4) holds.** `startNextProgram` runs an idempotent profile update and then `enrollInProgram`, which reads before it inserts.
  - A retry after a lost response finds the active row and stops.
  - A race loses to `user_programs_one_active` and is swallowed.
  - The region calls `onDone` only on success. On failure it keeps the choice, disables the state control, blocks back and Android back while pending, and a second press retries.
- **Today re-enters first-run (Review Focus 3), apart from one gap below.** `onSuccess` awaits the `latest-program` refetch before panning. Today's controller is mounted above the stage, so that query has an observer and is really refetched. The new program's completions are prefetched. `useDayArrival` keys `lastDealtDay` per `(user, program)`, so day 1 of the new program is undealt and `arrival` becomes `first-run`. The flip, `failureDay` and `openKind` state all reset or are harmless when the day number goes 20 → 1.
- **The repo rules are kept.**
  - Every hook comes before any branch.
  - No component is resolved into a variable.
  - Every string has a CMS field and a `copy.ts` fallback, and `nextProgram`, its `emptyState.cta` and `programCompleteState.cta` are listed in `check:content`'s required keys.
  - The relationship-state vocabulary is the right one.
  - The `Database` type is untouched.
- **Motion follows the "repeated motion stays quick" rule.** The re-deal is a separate `quick` pace on `Rise`: no lead-in, the fifth block lands by 270 ms, the same Fade under Reduce Motion. `Offer key={state}` re-deals only the offer.
- **The deviations are justified and recorded:** R1–R7, `carry={false}` on `ProgramHero` so no slot name collides with the results step, and the lab left in place (R6).

### Issues

#### Critical

None.

#### Important

**I1. The tab bar blinks out after the camera lands on `next`** `(ledger: Task 7 #2)`
`good-partner/src/components/scenes/home-scene.tsx:171-177`
- **What:** `tabsHidden` becomes true on the frame `leaving` clears, and the tab bar unmounts with no exit motion. The bottom HUD inset also shrinks on the same frame. Stage has a rise for tabs arriving with a move (`stage.tsx` ~507-525) but no drop.
- **Why it matters:** this is the once-a-program moment the user wants to feel like a game. The last thing that happens as the camera settles is a piece of chrome vanishing. It happens on every entry to the region, and it contradicts a stated design requirement.
- **Fix:** mirror the rise in Stage. When `tabs` goes from present to absent during a move, drive `tabsRise` to 0 over the first part of the move. The footer step-aside already uses 0–40 % of `progress`, so the same window is a natural choice. Unmount the tabs on landing. Alternatively, hand Stage a `tabsAway` flag and let it animate the drop before dropping the tabs from layout.

**I2. Pressing an alternative gives no pending feedback, and a failure is reported under the hero** `(ledger: Task 7 #1)`
`good-partner/src/components/scenes/home/next-program-region.tsx:450, 467` and `good-partner/src/components/program/program-offer.tsx` (`AlternativeRow`)
- **What:** `pendingId` drives `loading` only on `ProgramHero`. Pressing an `AlternativeRow` starts a write that waits on three things in turn:
  - the profile update;
  - the enrolment read and insert;
  - the awaited refetches, including `fetchLatestProgram`'s three sequential queries.

  During that wait the only visible change is the state control going disabled. On failure, `FieldError` renders under the hero card, naming the alternative.
- **Why it matters:** on cellular the wait is 1–2 s. To the user, the row they pressed does nothing. The error then appears attached to a different card.
- **Fix:** give `AlternativeRow` a `loading` prop: a spinner in the chevron slot and `accessibilityState.busy`, driven by `pendingId === alt.program.programId`. Render the start error under whichever piece was pressed, or once under the whole offer.

#### Minor

**M1. Production deploy of `user_programs_once`: no dedupe step, and the push is not recorded** `(ledger: Task 4 ⚠️)`
`supabase/migrations/20261125000001_program_once.sql`, `docs/status.md:41-60`
- **Can production already hold duplicates? Through the app, no.** At 173563d:
  - `enrollInProgram` was called only from onboarding, and it returns early if any program is active.
  - Concurrent inserts lose to `user_programs_one_active`. Swallowing every 23505 only ever hid rows that were never written.
  - `program-complete` had no footer action, so day 20 led nowhere.
  - The one way back into the quiz is Today's `no-program` kind. It requires `fetchLatestProgram` to find no active and no completed row, so a user who had finished a program could never reach it.

  Duplicates could only come from hand-written SQL: test accounts, or seeding like the smoke checklist's "seed 19 completions". If any exist, the plain `create unique index` fails, and `supabase db push` fails loudly rather than corrupting data.
- **What is still missing:** `status.md` lists the Sanity production writes but not the pending migration push.
- **Fix:** add a pre-flight to the deploy notes and run it before `db push`:
  `select user_id, program_id, count(*) from public.user_programs where status <> 'abandoned' group by 1,2 having count(*) > 1;`
  The app and the index can ship in either order: without the index the app only lacks the guard.

**M2. The tie-break divergence is real, and wider on the next-program screen** `(ledger: Task 5)`
`good-partner/src/utils/scoring/match-program.ts:24` vs `good-partner/src/utils/scoring/weakest.ts`
- **What:** `rankPrograms` breaks ties by the key order of `dimension_scores`. `weakestTwo` and `matchReason` break them by config order.
  - On results, the key order is `calculateScores`' question order.
  - On the next-program screen, the scores come back from **jsonb**, which stores keys shortest-first: presence, curiosity, expression, initiative, resilience, reliability.

  So with curiosity tied with expression, initiative or resilience, the ranking treats curiosity as the weakest, but the copy treats the other one as the weakest.
- **Effect, given Decision 14:** the best match, built around the tied-lowest dimension the ranking picked, gets the plain template ("Built around Curiosity and Expression"). An alternative built around the other tied dimension gets "Works Expression, your lowest score". Neither sentence is false, because it is a tie. But the screen implies the alternative fits the user's lowest score better than the best match does. Integer-rounded averages make ties plausible.
- **Fix (small):** give `rankPrograms` an optional `order: string[]` (config dimension ids) and sort `[score, index-in-order]`. Pass `config.dimensions` from both callers. Better still, have it take the weakest two from `weakestTwo`, so one function owns "weakest".

**M3. Today can pass through a skeleton between "Start" and first-run**
`good-partner/src/components/scenes/home/next-program-region.tsx:117-130`
- **What:** `todayLoading` waits on the open day's action (`needsAction && action`). The new program's day-1 action is not prefetched. Once the `latest-program` refetch lands, Today's kind goes `program-complete` → `loading` → `first-run`, and the action fetch races the 460 ms pan down. On a slow network the user lands on a skeleton before "Begin day 1".
- **Fix:** add a prefetch of `actionQueryKey(<day-1 actionId>)` to the `Promise.all`. The id comes from `computeCurrentDayInfo(1, program).actionId`, the same derivation Today uses.

**M4. The entry show plays mostly under the pan** `(ledger: Task 7 #3)`
`next-program-region.tsx:251` onward
- **What:** the region mounts when the pan starts. With cached data, the header lands at about 350 ms and the offer blocks at about 510–670 ms, against a 460 ms pan. Most of the once-a-program show happens while the camera is still moving.
- **First entry is different:** `completed-programs` has no cache (`staleTime: 0`, and this region is its only reader), and the onboarding flow is usually garbage-collected by day 20. So the first entry opens on a skeleton.
- **Fix:** start the `full` deal when the camera lands (`controller.leaving === null`, or `arrivals`). Prefetch `completedProgramsQueryKey` and the onboarding flow when Today's kind becomes `program-complete`, or on the CTA press. The show then plays on arrival, over real data.

**M5. `enrollInProgram` succeeds silently when a *different* program is already active**
`good-partner/src/utils/supabase/api/onboarding.ts:121`
- **What:** `startNextProgram` reports success whenever *any* program is active. In two cases that is not the program the user just chose:
  - a lost response, then a state flip, then picking a different program;
  - a second device that already started one.

  The user picks P3 and lands on P5's first run.
- **Why Minor:** it is unlikely, and nothing is double-enrolled.
- **Fix:** have the read return `program_id`, and have `startNextProgram` throw, or refetch and say so, when it differs from `input.program.programId`.

**M6. The Studio description of `nextPrograms` misstates the rule**
`studio-gp/schemaTypes/program/program.ts:72-73`
- **What:** the description says "The app offers the first one that fits…". The code (Decision 5) picks the **highest-scoring** available transition and uses the owner's order only to break ties. For example, after P1 with reliability lowest, P6 beats P5.
- **Why it matters:** editors will author with the wrong model.
- **Fix:** reword it, for example: "In order of preference. The app offers whichever of these best fits the user's scores and is available to them; this order breaks ties."

**M7. Two accessibility gaps on the region** `(ledger: Task 7 #4)`
`next-program-region.tsx:345, 250`
- The `radiogroup` has no `accessibilityLabel`, so "Your relationship now" is not announced with the group.
- The back `IconButton` is not marked disabled while a start is pending, though it ignores the press.
- **Fix:** label the group with `copy.stateLabel`, and pass `accessibilityState={{ disabled: pending }}` to the back button.

**M8. The completed-programs query key has no user id, and the cache is never cleared on a user change** `(ledger: Task 4)`
`good-partner/src/utils/supabase/api/next-program.ts:8`
- **Judgement: the new screen does not make the existing gap more visible.**
  - The app has no sign-out UI: there is no `signOut` call anywhere in `good-partner/`. A user change needs a session to end some other way and a different account to sign in without an app restart.
  - In that case Today itself already shows the previous user's program first: `["latest-program"]` has no user id and a 5-minute staleTime.
  - The new screen can only be reached from the second user's own `program-complete`, and with `staleTime: 0` it refetches on mount.
- **Fix (can wait):** call `queryClient.clear()` in `AuthProvider` when `nextUserId !== currentUserId`, or on the transition to no session. That covers every user-keyed query at once.

**M9. Docs** `(ledger: Task 8)`
- `docs/status.md:58`: "(the new copy field above)" should say *below*; the Ledge v2 section is at line 93.
- `docs/status.md`: the list of production writes names only the `todayPage` backfill. Task 5 also backfilled `resultsStep.programSubtitleOne` and `programSubtitleNone`. The pending Supabase migration push (M1) is not listed either.
- `docs/product-gaps.md:24`: "the finale's CTA opens 'Your next program'" contradicts line 19 ("The finale's CTA is 'See how you've changed'"). The next-program screen is opened by Today's `program-complete` footer.
- `docs/status.md:59`: "see the branch's final review" now resolves to this file. Link it by path.
- The rest of Task 8's minors can wait: the flows.md wall of text, the product-gaps strike inconsistency, and the product-gaps:94 wording.

**M10. No state shown when the profile holds `null`**
`next-program-region.tsx:183`, offer block ~296
- **What:** a profile whose `relationship_state` is `null` gets the three-way control with nothing selected and nothing under it. A legacy answer is coerced to `null` by `toRelationshipState`. The control is the obvious affordance, so the screen is not stuck, but it looks unfinished.
- **Can wait:** a skeleton-free hint or a soft prompt under the control would close it.

**Ledger items that can wait (no action before merge):**
- `ProgramHero` can draw an empty Preview if `onPreview` is passed without `previewLabel`. Pair them in the type when next touched.
- `ProgramMeta` lives under `onboarding/`.
- The `bestMatch` prop is redundant: always true from `programOffer`.
- The region file is 496 lines; `StateControl` and an `useNextOffer` hook would split it.
- A missing `userId` makes `choose` a silent no-op. It is unreachable on the home scene.
- The profile update is not row-checked; that is the existing `completeOnboarding` pattern.
- `program-offer.tsx:88` has an odd indent on `const card = (`.
- The import script creates empty-patch noise and never unsets fields. It is a one-off tool that has already run.
- Task 2 check gaps:
  - the 2→3 and P8-unlock checks also pass on score alone; `transitions beat overlap` is the real guard;
  - there are no `after` edge-case checks;
  - `matchCoverage` counts repeated ids.
- Content-check cosmetics: a dangling ref prints "program-9", the `programOffer` call is duplicated, and rows are in config order.

### Declined to judge

- **Starting day 1 of the next program on the same calendar day as day 20.** The plan is silent, and Review Focus 3 expects an immediate first run.
- **P8 unlocking from any two completed programs, including two strained ones.** This is the owner's content rule (`minCompletedPrograms`), not code.
- **The defaults for open questions 1–6** (lock meaning, transitions out of 6, 7 and 8, still strained after 2, score-0 cells). They are the owner's.
- **The four score-0 coverage cells.** They are a content gap that the report tracks, by design.
- **Whether a content-rise, rather than dealing cards, is game-like enough for the entry.** The plan chose the results step's `Rise` explicitly and the UX pass accepted it. I raised only its timing (M4).
- **Motion feel and anything else only a device can show.** The device pass is the user's (R5).
- **Leaving the lab in place and not moving screens into `screens-v2.js`.** Ruled in R6.
- **`check:content`'s `todayPage.finaleBookCaption` failure.** It predates the branch (R7).
- **The import script switching from createOrReplace to patch.** It is a one-off tool, already applied and verified in Task 1.

### Recommendations

1. **Before merge, one small fix wave:**
   - I1 (tab bar drop) and I2 (pending state and error on the alternative row).
   - The cheap ones alongside: M3 (prefetch the day-1 action), M6 (Studio description), M7 (accessibility), M9 (docs).
   - M2 (config-order tie-break) is a few lines and closes the copy inconsistency; worth taking now.
2. **Deploy:** run M1's duplicate query against production before `supabase db push`, and record the push in `status.md`.
3. **Device pass (§4b):** add two checks.
   - Watch the bottom of the screen as the camera lands on `next` (I1).
   - Start the alternative, not the best match, on a throttled network (I2, M3).
4. **Later:** clear the query cache on a user change (M8). Start the entry deal on arrival and prefetch the region's data from `program-complete` (M4). Tighten `enrollInProgram` to report a different active program (M5).

### Assessment

**Ready to merge?** With fixes

**Reasoning:** The logic, data guards, retry safety and Today's re-entry into first-run are sound and checked. Typecheck is clean and 224/224 checks pass. Two small UI fixes are needed before this ships: the tab bar must not blink out on landing, and the alternative row needs pending and error feedback. The tab bar one breaks the user's stated motion requirement at a once-a-program moment. After those, the remaining items are Minor or wait for the device pass.
