---
name: Code review 15, the wave 4 content pass
description: Review of a646627..5b2b41e on feat/v1-copy. The 63 gap entries move into the Studio schema, the fallbacks and useCopy(); mergeCopy's shape is required; check:content gains a written-price rule. Verdicts, what holds, minor findings, what was not verified.
---

# Code review 15: the content pass

Range `a646627..5b2b41e` (five commits), branch `feat/v1-copy`.

**Spec compliance: pass**
**Quality: approved**

Findings: 0 critical, 0 important, 4 minor.

## What holds

**Fidelity, checked mechanically.** I rebuilt the 63 old gap entries from `git show a646627:...copy-gaps/<slice>.ts` (8 files, the onboarding and account files flattened) and compared each with `COPY_FALLBACK` at its new path with `!==`: 63 of 63 identical, 0 mismatches. For each one I also confirmed the same text sits in the schema as `copy('<key>', '<text>'` (apostrophes escaped), so the schema initial value, the generated fallback and the old wording agree byte for byte. Placeholders (`{n}`, `{total}`, `{unit}`, `{count}`, `{limit}`, `{hint}`, `{dimension}`, `{monthly}` and the rest) are intact, and every reader still calls `fill()` with the same variables as before; the diff only swaps the first argument.

**Readers.** Each of the 53 keys is read from the path the key table names. I read every changed call site in the diff. The two renames are right: `saveError` becomes `sealedLetter.skipError` and is read only in the Skip handler (`letter-write.tsx`), while `sealError` stays in the Seal handler; `momentGraphA11y` becomes `programEnd.graphA11y`. Same-typed lines that could be swapped silently (`continueError` and `skipError`, both "Couldn't save that. Try again.") are read by the right screens: Continue on the moment and the opened letter use `programEnd.continueError`, Skip uses `sealedLetter.skipError`. No import of `@/constants/copy-gaps/*` is left in `src/` outside the gap files themselves (`grep` empty), and `MeGaps` and `chartValueGain` are gone. A grep for string-literal `accessibilityLabel`, `label`, `placeholder`, `groupLabel` and `setNotice("...")` in non-dev components finds only the two dev-tool buttons in `shell/app-shell.tsx:260,272`.

**The merged `Done`.** Onboarding's `setup.typingDone` and `clockDone` were both exactly `"Done"`, so merging them into `chrome.keypadDone` changes no wording. One word is right for both: each is the bar over the number pad that commits what was typed (a time, or years and months). The schema description names all three places. The only cost is that an editor can no longer word them differently; the old `me.ts` note asked for exactly this join. The same holds for the clock words and the tile words: the three old copies were identical, now one field each.

**Schema.** All five touched files put each new field in the section its neighbours belong to, with the file's own `copy(key, text, description)` helper and a description that names the screen and any variables: tiles and `pillHint` in `position`, scores and chart in `states`, `channelName` in `notifications`, spoken card lines in `card`, `monthlyPrice` next to `otherOptions`, store errors in `store`. The generated `Copy` type, fallbacks and GROQ projection are regenerated together (the sha256 trailer changed and `copy.check.mjs` verifies it).

**`kept.loadError` removal is complete.** It is gone from `me.ts`, the `Copy` type, the fallback, the GROQ projection and `MOVES`. Nothing in `src/`, `scripts/` or `schemaTypes/` reads it (only docs mention it). The Me tab's error state uses `chrome.genericErrorState`, as the rulings say.

**Import script.** `import-revision.ts` is unchanged, and it does not need to change. `seeded()` calls `fill()`, which takes the schema seed only where the dataset value is `undefined` or `null` (or a listed `SUPERSEDED` old wording, and none of the new fields are in that table). An editor's existing string is kept. The dataset guard (`dataset !== 'revision' && ALLOW_DATASET !== dataset` exits 1) is untouched. The only removal is `profilePage.kept.loadError`, which `pruneToFields` unsets because the schema no longer has it. The report's dry run shows exactly that: 5 copy documents, 1 removed. The `MOVES` entry removed meant the old `errorState.heading` is no longer copied into `kept.loadError`, which is correct for an unread field.

**`mergeCopy`.** `CopyShape.bounds` and `.lists` are required, `shape` has no default, and the `?.` guards are gone. The only app caller is `api/copy.ts:10` which already passed `{ bounds: COPY_BOUNDS, lists: COPY_LISTS }`. No other caller exists outside the check, where the fixtures now pass an explicit `NONE`. No caller can silently lose quotes or number bounds, and the compiler now refuses a caller that tries.

**Written-price rule.** I ran `writtenPriceIn` on these: `34.99 USD`, `$34.99`, `€35`, `35 €`, `USD 34.99`, `£4.99/mo`, `CHF 35` all true; `{annual} / year`, `7 days`, `20 actions`, `Try 7 days free, then {annual}`, `$ {annual}`, `{monthly}5` all false; `{annual}$5` true. It is the app's detector: `writtenPriceIn` is `hasHardPrice` with each `{token}` blanked to `_`, and `fillPrice`, `figureParts` and `content-revision.mjs` B6 all call it (B6 is no longer a separate `[$€£]\s?\d` regex). B6 scans every string of `paywallPage` via `stringsOf`.

**Non-component callers.** None needed a hook. The pure functions (`meModel`, `identityHeading`, `identityLine`, `chartLabel`, `failureLine`, `tileLabel`, `paywallModel`) now take `copy` (or the relevant slice) from their component. `ensureChannel(name)` and `requestPermission(channelName)` take the name as an argument; the two callers, `NotificationsHost` and `useNotificationPermission`, read it with `useCopy()` at the top of the component or hook, before any return. In `NotificationsHost` the channel effect now lists `channelName` in its dependencies, so it re-runs once the CMS copy replaces the fallback; `ensureChannel` is idempotent, so that is harmless. Every component that gained `useCopy()` calls it unconditionally with the other hooks (checked in `letter-write`, `letter-return`, `done-action-sheet`, `stage-list`, `today-head`, `when-sheet`, `code-screen`, `intro-step`, `results-step`, `setup-step`, the Me sheets). `tileLabel`'s only caller is `today-head.tsx:127`; the inline lambda is called only for its string, not in an effect dependency, so the new identity costs nothing.

**check:content.** I ran it once (read only): 52 `B1 ... is empty` and 1 `B2 profilePage.kept.loadError is not a field of the schema`, nothing else. This matches the report.

## Findings

### Critical

None.

### Important

None.

### Minor

1. **Two unrequested description edits in the schema.** `studio-gp/schemaTypes/pages/paywall/offer.ts` (the `restoreError` field gained a description, "When a restore finds nothing to restore.") and `studio-gp/schemaTypes/pages/today/loop.ts` (the `card` section's description gained "and the card's spoken lines"). Both are description-only and harmless, and the first disambiguates `restoreError` from the new `restoreFailed`. Scenario: none breaks; they only widen the diff against "nothing else in the schema changed". Fix: none needed; mention them in the PR text.

2. **The detector reads currency signs and ISO codes, not currency words.** `writtenPriceIn("35 dollars")` and `writtenPriceIn("34,99 euros")` are false, so an editor could write a price in words and pass B6. Scenario: a paywall bullet "Just 35 dollars a year" reaches the screen. This is the app's existing detector (`hasHardPrice`), so check and app agree and nothing regresses from the old regex; but the claim "prices come from the store" is only enforced for signs and codes. Fix (optional): add `dollars?|euros?|pounds?` to the pattern when the owner wants it; the check and the app change together because they share the function.

3. **Uppercase ISO codes are case sensitive and include real words.** `writtenPriceIn("5 TRY")` is true (Turkish lira). Scenario: a shouted line such as "TAKE 5 TRY" would trip B6 as a false positive. It would show as a clear B6 message with the path, so an editor can see it at once. Fix: none needed unless it happens.

4. **Dev-only literal.** `src/components/dev/primitives-gallery.tsx:71` still builds its own tile label, `Action ${n} of 20, ...`, for the dev gallery. It is not user-facing, and the dev scenarios were out of the brief's scope. Fix: none.

## Could not verify

- I did not run the app, the typecheck, the lint or `npm run check` (told not to). I rely on the report for those.
- I did not run `export-app-copy.ts`, so I did not regenerate the fallback to compare it with the committed file. I checked that the 63 texts are in both the schema and the fallback, and that `copy.check.mjs`'s sha256 rule covers hand-edits, but not the other ~9,300 leaves.
- I did not run the import. The dry-run output is the builder's; I read the code path (`fill`, `seeded`, `schemaOnly`, the patch planner) instead and it matches.
- "No string literal left in a component" is a grep over common prop names, not a proof; JSX text children and template strings in other props were not exhaustively searched.
- Whether the hosted Studio and dataset still match the schema after the owner's apply and deploy steps (nothing hosted was written).
