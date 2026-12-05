---
name: v1-app-build-code-review-08-program-screen
description: Code review of slice S2 Program screen as merged into feat/v1-app (be52355..edae1eb), against the contract amendments §0 and §6, the features-a spec review's 08 section, spec 08 with its "As built", and architecture §3, §4.1 and §8. Spec compliance passes. One important defect: "Continue my program" on the live form does nothing for a free user on actions 1 to 4, because F4's gate rule refuses the press. That needs a ruling and a fix round. Five minor findings.
---

# v1 app build: code review, S2 Program screen

Spec compliance: pass
Quality: changes needed

I read the diff `be52355..edae1eb` (docs excluded) against amendments §0 and §6, the features-a review's
"08 Program screen (S2)" section (verdict ready, notes only: all three are applied), spec 08 with its
"As built", and architecture §3, §4.1 and §8. I read the code in the merged tree and traced it into
F4's nav (`components/shell/nav.tsx`, `nav-rules.ts`), `hooks/use-loop.ts`, `hooks/use-loop-actions.ts`,
`components/sheet.tsx`, `components/onboarding/screen-shell.tsx` and F5's parts. I ran the three
checks: `program-rows` 10 pass, `done-action` 11 pass, `row-tone` 4 pass. Acceptance's two greps are
clean: no user-facing literal in `components/program/*.tsx`, and no `@/` value import in the pure
modules.

**Contract.** `ProgramRegion()`, `ProgramScreen(p: ProgramScreenProps)` (the union of A §6.6 with
the granted optional `showOthers`), `OtherProgramsSheet` and `DoneActionSheet({ target, onClose })`
match A §6.6 and amendments §6 name for name. `ProgramRegion` registers no `BackHandler` (§0.2). The
locked form draws no top row and its own `ScreenShell` and pinned foot. The live form draws its back
icon as its first content row. The locked form passes `preview` and `intensityWord`, and the live form
passes neither. `StageList` passes `divider` on rows two to four. The done-action sheet uses `MetaRow`
and `LinedField size="sheet"`. Copy uses `genericErrorState`, `retryCta` and `loadingLabel`, and the
gaps file exports `gaps` with `tileDone`, `tileCurrent`, `tileLater` in 08 §7's words. All eleven
§8 scenario ids are registered. They cover every case A §5's acceptance names.

**Rules.** `programRows`, `previewRows`, `doneActionView`, `noteChange` and `rowTone` follow §5's
rules as written. I checked the completed run, the lapsed run's fully done stage 2, a pending store, and
a closed or carried card.

**The done-action sheet's writing.**
- Double submit: the `Button` is inert while `loading`, and `useLoopActions`' `once("saveNote")`
  hands a second call the running promise.
- Failure: the editor stays in writing, keeps its text and shows the notice. `guarded` refreshes `["db"]`
  first.
- Stale data: `saveNote` awaits `refetchQueries` on the completions key before it resolves, so
  reading shows the saved note at once. Nothing after the `await` decides on a captured value.
- Dismissal: closing is blocked while the save is in flight (`locked`), Android back included. A new
  target resets the sheet to reading. The held target keeps the content up while the sheet animates out.
- Hooks: every component calls its hooks before any early return. No effect does harm if it runs
  twice.

**Ownership.**
- `components/ui/stage-row.tsx`: one line. A done tile in a locked row now gets `onPressDone`. The
  signature is unchanged. F5's spec (05 l. 316) only says "when given". The only other caller is
  `primitives-gallery.tsx`, and it passes no `onPressDone` on its locked rows, so nothing else changes.
  Accepted.
- `components/ui/lined-field.tsx`: one optional `autoFocus` prop, default `false`. Both existing calls
  are unchanged. Accepted.
- `DoneActionPanel`: an extra export from a contract file, used only by `scenarios/program.tsx`. It is
  the smallest way to open the sheet in writing without changing the contract's props. Accepted. Another
  slice should not import it, and its doc comment says so.

| # | Severity | File and line | What is wrong | Failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `components/program/program-screen.tsx` 226 to 231, with `components/shell/nav-rules.ts` 64 to 67 (F4) | The live form pins "Continue my program" whenever `anyLocked`, which is what spec §4.2 row 5, risk 8, D §9 and the lab ask (`programBody` l. 306: `foot: anyLocked ? mainBtn(..., act("paywall"))`; the lab's `paywall` hand opens unconditionally). The button calls `nav.openPaywall('gate')`. F4's `planPaywall('gate')` opens only when the *next* slot resolves `locked`: a Locked view's `slot` or a Done view's `nextSlot`. Any other view gives `next = null` and `CLOSED` (06 l. 812; `nav-rules.check.mjs` 92 asserts `waiting` stays closed). | A free user on action 2 (fixture `active`, the `program.live · mid stage 1` scenario) opens the board. Stages 2 to 4 show the lock and "Continue my program" is pinned. The view is a `card`, so tapping it does nothing: no paywall, no feedback. The same happens on every `card` view and on a Done view whose `nextSlot` is still in stage 1, which covers a free user's first four actions. This fails the device-pass acceptance "Continue my program opens the gate paywall". | Rule it across S2 and F4. My recommendation, as one minimal foreign edit with its check: in `planPaywall`'s `gate` case, when `next` is null, fall back to the first gated stage's first slot that resolves `locked` (`[6, 11, 16].find(s => f.access(s) === 'locked')`). Change `nav-rules.check.mjs` 92 to expect `open` for `waiting` on a free user, and add a subscriber case that stays closed. Today only calls `gate` from the locked card and from One more on a paywalled Done view, so its behaviour is unchanged. The other option, showing the foot only when the gate would open, departs from the lab and from D §9. |
| 2 | minor | `components/program/done-action-sheet.tsx` 78 to 83, 119 | `open` is `target !== null && view !== null`. When the target cannot be resolved, the sheet never opens and never calls `onClose`, so the nav's `doneAction` stays set. `doneActionView` returns null when `actions[completion.actionId]` is missing, and `deriveLoop`'s `contentError` only covers the sequence length, so the loop is still `ready` with the done tile drawn. | An action retired from the dataset after a user did it. Its done tile (here, or on Today) does nothing when tapped. `nav.doneAction` stays non-null, so `readFacts().sheetOpen` is true and `planPaywall('soft')` refuses the soft offer until another done-action sheet opens and closes. | Once the data is in (`actions.data` and `programs.data` defined, `loop.status === "ready"`), a non-null `target` whose view is null calls `onClose()` in an effect. Optionally draw the tile as not pressable. |
| 3 | minor | `components/program/program-screen.tsx` 109 to 122 | While `starting`, "See other programs" is greyed and takes no touches, but it is not announced as disabled: `Link` takes no `disabled` and sets no `accessibilityState`. The press guard means nothing opens. | VoiceOver reads "See other programs, link" during enrolment, and a double tap silently does nothing. Spec §4.3 row 3 says "Disabled while `starting`". The builder already lists this for the device pass. | Wrap the `Link` in a view with `accessibilityState={{ disabled: starting }}` and `accessible`, labelled with the line and the `link` role. Or ask F5 for an optional `disabled` on `Link` (a foreign edit that keeps the signature). |
| 4 | minor | `components/program/done-action-sheet.tsx` 199 to 201 | The Add / Edit control is F5's `Link`, which sets `accessibilityRole="link"`. It does not navigate: it switches the sheet into writing. Spec §4.6 asks for a button whose label is its line. The visual swap from `Button` to `Link` is sound and recorded in "As built". The role is not. | A screen-reader user hears "Edit note, link" for an in-place action. | Keep the look, but render the control through a pressable with `accessibilityRole="button"`. Or have `Link` take an optional role (a foreign edit to F5). |
| 5 | minor | `components/program/program-rows.check.mjs`; `done-action.check.mjs` | Three mutations survive the checks. (a) Dropping `first >= FIRST_GATED` passes, because the `free` stub returns `open` for slots 1 to 5. (b) Calling `access(6)` for every row instead of `access(first)` passes, because every stub is monotone from 6. (c) Hard-coding `total: 20` passes, because every fixture run has 20 slots. | A regression in any of the three rules would ship green. | Add these cases. An `access` that returns `locked` for every slot: row 1 must stay open. An `access` locked only at 11 and up: row 2 open, rows 3 and 4 locked. A run whose `sequence` has a length other than 20: `total` follows it. |

## Could not verify without a device

- Finding 1's outcome on the real home scene: whether a free user anywhere in stage 1 sees any
  response at all. I traced it in the code. It was not observed.
- `autoFocus` on the note field: whether the keyboard rises cleanly inside an already open sheet, the
  panel riding it on a small phone, and the field and Save staying above the keyboard.
- Focus returning to the header after Save. `sendAccessibilityEvent(..., "focus")` runs when the
  reading view mounts. Whether VoiceOver and TalkBack land on it, and whether the reset to reading when a
  new target arrives (which also fires that effect) fights the `Sheet`'s own focus as it opens.
- Whether screen-reader focus follows the keyboard into the note field on entering writing (spec §4.6).
  Only `autoFocus` moves it.
- The locked form's remount on a new program (`ScreenShell` keyed on `programId`): no flash of the
  footer, and the 180 ms `FadeIn` inside S3a's step motion.
- The other-programs sheet with many rows on a small phone. `Sheet` has no scroll view, so rows past the
  panel's height would be out of reach. The thriving ranking in the sandbox has fewer than seven rows,
  so I could not reproduce this.
- Review note 2: a free user's lock and foot appear only once the store answers (the layout jumps by
  the foot's height).
- Row colours in dark and in sunlight, and the tile labels spoken with VoiceOver and TalkBack.

## Re-review of fix round 1

Spec compliance: pass
Quality: approved

Scope: my five findings. The S2 fixes are `edae1eb..a613de9`. Finding 1's fix is in the shell
(`nav-rules.ts`, `nav-rules.check.mjs`). I read both in the merged tree (`65fef68`). I ran the three S2
checks: `program-rows` 12 pass, `done-action` 12 pass, `row-tone` 4 pass. For finding 5 I re-ran each
of the three mutations on a copy in the scratchpad, and each one now fails a case.

| # | Verdict | What I checked |
| --- | --- | --- |
| 1 | fixed | `planPaywall`'s `gate` case still uses the view's own next slot when it is locked. Otherwise it takes the first of `STAGE_OPENINGS` (6, 11, 16) that `access` calls `locked`. If there is none, or entitlements are loading, it stays closed. The check asserts that a free user's `waiting` and stage-1 `done` open the gate. It also asserts that `subscriberMid`, `waiting` and `done` with open entitlements, and loading entitlements, stay closed. "Continue my program" on the board now opens the gate paywall for a free user from action 1, as the lab does. Today's only other gate callers (the locked card, and One more on a paywalled Done view) reach the first branch as before. One side effect, which matches the lab's `openPaywall`: a first press in stage 1 stamps `paywall_first_seen_at`, so a later gate press can show Return. |
| 2 | fixed | `unresolvable` is true when the target is non-null and the view is null, once the loop is `ready` and actions and programs are loaded. An effect then calls `onClose()`, which clears the nav's `doneAction`, so `sheetOpen` no longer holds back the soft offer. The effect cannot loop: after `onClose` the target is null and `unresolvable` turns false. With the gallery's no-op `onClose` it re-runs harmlessly. It also covers a sheet that is open when its data disappears: the sheet closes instead of going blank. The tile still presses and nothing shows, which the spec allows (§4.6: null keeps the sheet closed). |
| 3 | fixed | "See other programs" is now `TextAction tone="quiet" disabled={starting}`. That is a `Pressable` with `disabled` and `accessibilityState={{ disabled }}`, announced as a button and drawn at 50%. The press guard is no longer needed: a disabled `Pressable` does not fire. |
| 4 | fixed | Add / Edit note is `TextAction` in its accent tone, with `accessibilityRole="button"`. The look matches `Link`'s accent tone line for line: an overline in `text-accent`, the same hit slop, `active:opacity-60`. |
| 5 | fixed | There are three new cases. Locked at every slot: stage 1 stays open. Locked only from 11: stage 2 open, stages 3 and 4 locked. A sequence that is not 20 long: `total` follows it. Removing `first >= FIRST_GATED`, calling `access(6)` for every row, and hard-coding `total: 20` each fail one case now. |

**Contract.** Unchanged. `ProgramRegion`, `ProgramScreen` and `ProgramScreenProps`,
`OtherProgramsSheet` and `DoneActionSheet` (with `DoneActionPanel`) keep their exports and props. The
only new export is `TextAction`, in a new file in `components/program/`, which S2 owns.

**Introduced by the fixes.** No defect. Two notes:

- `TextAction` has no navy form, unlike `Link`. Every current use is on paper (the locked form's foot,
  the sheet's note card), so nothing is wrong today. A host that put the locked form on the night ground
  would get lavender on navy.
- Out of scope (F4's fix round, not S2's): `saveNote` now goes through `inOrder` instead of `once`. My
  earlier reading of double submit still holds through the `Button`'s `loading`, and through the
  refetch the action awaits before it resolves (which I read before this round). I did not re-trace
  `inOrder` itself.

The device-pass list above still stands. Add one item: the disabled "See other programs" read by
VoiceOver and TalkBack while Start is in flight.
