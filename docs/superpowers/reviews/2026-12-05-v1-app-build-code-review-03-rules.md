# v1 app build: code review, 03 Rules (F2)

Spec compliance: pass
Quality: approved

Reviewed `git diff 6a6efe3..97a0377 -- good-partner/src/utils/loop` against the spec
(`2026-12-05-v1-app-build-03-rules.md`, including "As built"), its spec review (section 03), architecture §6.3,
the lab's `v1-revision-loop.js` and its 56 cases.

Every ported function was compared line by line with the lab function of the same name. `dayKey`, `nextMorning`,
`today`, `openedOn`, `position`, `daysTaken`, `notificationPlan`, `sequenceAnchor`, `purchaseSequence`,
`celebrationLine`, `rankPrograms`, `programReason`, `nextPrograms`, `resolveAccess`, `canStart`, `paywallVariant`,
`paywallBlocks`, `programEndStep`, `scores`, `gains`, `strongest`, `lowest` and the time helpers keep the lab's
logic. Every change is one that spec §4.6 names: the six Done fields, the two-done `opensPaywall`, no `mornings`
input, the empty-pool guard, `replaceAll`, the `isOpenText` skip, the empty-ranking reason, code points in
`letterOk`, `openText`. `quizScores` matches `master:…/calculate-scores.ts`. All exported signatures match §6.3,
plus the generic `P extends ProgramShape` tightening that §4.5 allows.

The 56 ported cases use the same inputs and expected values as the lab's. The only fixture changes are the ones
§4.3 lists (`ent`, `row`, full `TodayView`s, `upTo` for `mornings`, `{ kind: "text" }`, string ids). Several
cases add asserts, and none is weaker. The `upTo` rewrite of `mornings: 1` and `mornings: 2` gives the same
results, including dropping `stillHere`.

Across a daylight-saving change, `keyOf`, `msOfKey`, `addDays`, `mondayOf` and `daysTaken` work on UTC-midnight
`WallMs`, so a key never shifts and day counts stay whole. Plan mornings are `first + (n - 1) * DAY` in wall time,
so each one lands at the set morning time; the real instant comes later from `fromWall`. `toWall` and `fromWall`
are written field by field, as the spec gives them. The London gap and overlap cases and the Chatham case assert
the spec's values.

The run reported 104 of 104 passing; I ran `node --test 'src/utils/loop/*.check.mjs'` again and got the same.

| # | Severity | File and line | What is wrong | Why it matters | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | minor | `today.ts:49` | `run.sequence[next - 1].intensity` throws when the sequence holds fewer than `next` actions. The lab does the same. | The sequence is 20 ids that F4 turns into `LoopAction`s from Sanity. If an action is missing from content and F4 drops it, Today throws on a Done day instead of degrading. §4.6 already makes "never throw on a CMS gap" the rule for the celebration line. | Use `run.sequence[next - 1]?.intensity !== "vulnerable"`, or state in the `LoopRun` doc comment that `sequence` always has 20 entries and F4 must guarantee it. |
| 2 | minor | `types.ts:10`, `today.ts:12-15,32-34` | `today`, `openedOn` and `position` assume `completions` is exactly slots 1 to n in slot order: `done = length`, `last = completions[done - 1]`, `sameDay[0]` is the earlier slot. Nothing in the type or the doc comment says so. | F4 builds `LoopRun.completions` from `fetchCompletions` (every run, order not stated in §6.2). If the list is unsorted or holds another run's rows, Today deals the wrong slot. | Add one line to the `LoopRun` doc comment: this run's completions only, sorted by slot, one per slot. |
| 3 | minor | `celebration-line.ts:26` | `recent.slice(-noRepeat)` with `noRepeat` 0 is `recent.slice(0)`, which blocks every recent line instead of none. The lab does the same. | `noRepeat` comes from the CMS (`celebrationLines.noRepeatWithin`). An editor who sets 0 to allow repeats gets the opposite: the pool runs dry and the line shown longest ago comes back every time. | Use `noRepeat > 0 ? recent.slice(-noRepeat) : []`, with one assert. |
| 4 | minor | `onboarding-steps.ts:9` | A question step's `index` now counts only the non-open-text items, but the lab's `index` was the position in the list passed in. §4.6 names the skip but not the renumbering. | If F3's free text is not the last item, `questions[step.index]` in S3a reads the wrong card. With F3's order (the 13 cards, then the free text) the two agree. | Say in the doc comment that `index` counts question cards and that S3a should look a card up by `key`, or keep the source index. |
| 5 | minor | `purity.check.mjs:44-58` | The zone rule catches local getters, `getTimezoneOffset` and `new Date(a, b, …)`. It does not catch other calls that read the zone: `Date.parse` or `new Date(string)` on a date-time without `Z`, `toLocale*String` and `Intl.DateTimeFormat`. | None is in the code today. A later edit could add one without tripping purity. The Chatham checks would probably catch it, but only in the three modules that set `TZ`. | Add `/Date\.parse\(`[^`]*T[^Z`]*`\)/`-style and `toLocale\|Intl\.` patterns to the banned list, or set `TZ = "Pacific/Chatham"` in every check. |

**Could not verify from reading**

- `fromWall` and `toWall` on Hermes across a spring gap and an autumn overlap. The checks prove Node only, and the
  spec leaves Hermes for the device pass (§11).
- `npm run typecheck`, `npm run lint` and `npm run check` across the whole app. I ran only the slice's own checks.
