# v1 app build: spec review, features A (07, 08, 11, 12)

5 December 2026. Review of the build specs for S1 Today, S2 the program screen, S4 Me and S5
Notifications, against the architecture (`2026-12-05-v1-app-build-00-architecture.md`), the design
and data model, rounds 2 to 4 (their "As built" sections), the lab (`v1-revision-lab.js`,
`v1-revision-loop.js`, `v1-revision-me.js`, `v1-revision-onboarding.js`, `v1-revision-ending.js`,
`parts.js`, `ledge.css`) and the installed `expo-notifications`. Builders read each correction below
as binding. Old app code is read with `git show master:good-partner/src/<path>` (D0 has merged).

Contract clashes are listed in one line each at the end and not adjudicated here.

---

## 07 Today (S1)

**Verdict: ready with fixes.** Must fix 1, should fix 3.

Checked and found faithful: every row of M §4.2 and its three transitions reach a body through
`today()` (§4.2, §5.1 cases 1 to 10); round 4's Done order (card, score or stage moment, "Your
note", tomorrow's line, then the button section with `mt-auto`, nothing pinned) in §4.10 and case
13; no first-time intro line (§4.3); round 3's beat timings match `ledge.css` 642 to 673 row by row,
with the skip, the short form and the Reduce Motion form; no dimension on the card's front (the
accent figure) and the burst in mint, white and the accent only; the vocabulary of D §5.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | must fix | §5.2, `beat.check.mjs` cases: "in every form each cue ends at or before `feedback`'s `at` except `feedback`" | Cannot pass with the spec's own table. In the short form `tile` runs 240 to 660 and `title` 360 to 620, both past `feedback` at 600. The lab does the same: the tile pop and the title fade run on under the rising sheet | `ledge.css` 646 (`.short .donetitle` at 360, 260 ms), 656 (`--tile: 240ms`, pop 420 ms), 712 (`.r1sheet.beat.short` at 600) | Replace the case with: "in `full` every cue ends at or before 1200; in every form every cue **starts** before `feedback`'s `at`". Keep the table's numbers as they are |
| 2 | should fix | §5.3, `burstPieces(24)` case "distance 80 to 180" | The lab shortens any piece that would pass x = −52 (`if (Math.cos(a) * far < -52) far = -52 / Math.cos(a)`). Angles reach about −135°, so a clamped piece can fly about 73, under 80. A faithful port fails the case | `parts.js` 321 to 322 | Case reads: "every distance at most 180; every piece with x > −52 has distance at least 80; no piece has x < −52 (clamped pieces sit at exactly −52)" |
| 3 | should fix | §4.5 "Remind me": "A pick calls `actions.remind(at)` when permission is `granted`; otherwise nothing is written and the `notificationsOff` notice shows" | Skips the ask. In the lab Remind me opens Later today, and a pick goes through `proceed`, which raises the ask while permission is unasked and fewer than two asks were made. A user who said Not now once would otherwise be told "Notifications are off" with no way to say yes | `v1-revision-lab.js` 664 (`remind`), 665 (`later` → `proceed`), 584 to 586 (`proceed`) | A Remind me pick runs the first row of `commitOnIt`'s table: if `useNotificationAsk().due`, close the sheet and `await ask()`; then `granted` → `actions.remind(at)`; otherwise no write and the `notificationsOff` notice |
| 4 | should fix | §8, row `sheet.notification-time` | S5 (spec 12 §8) owns this scenario and says S1 does not build it; S1 lists it too. Two files would register the same id | 12 §8, last paragraph | Drop the row from S1's §8 and from S1's acceptance item 5. S1's `first` group is the other four ids |
| 5 | note | §4.5 Custom, the button `fill(askCta, { time: clock(held) })` | `held` is a `WallMs`; `clock` takes an `"HH:MM"` | `sheetFor` `custom` uses `L.clockOf(t)` (lab 329) | `clockOf(held)` |
| 6 | note | §5.4 `customAccepts`: `typedLater(...) !== held` | Refuses retyping the time already held, which is a valid time | `typedLater` returns the same `at` (loop 466 to 472) | `parseClock(typed) !== null && typedLater({ typed, held: NaN, now, end }) <= end` (or compare against a sentinel, not `held`) |
| 7 | note | §5.1 case 9 | The pull and the swap's row resets are F4's writes (`useLoopActions.oneMore`, `swap`; F1's spec 02 l. 292, 709). S1's check can only feed `today()` the rows after the write | | Keep case 9 as "given the post-transition rows, the view is ...". The write itself is F4's to check (see cross-cutting) |
| 8 | note | §4.2, §4.11, §4.14: `Copy.chrome.retry`, `Copy.chrome.loading`, gaps `errorHeading`, `errorBody` | F3 names these `chrome.retryCta`, `chrome.loadingLabel`, and has `chrome.genericErrorState.{heading, body, cta}` | spec 04 l. 116 | Use F3's names; do not add `errorHeading` or `errorBody` gaps |

---

## 08 Program screen (S2)

**Verdict: ready.** Must fix 0, should fix 0.

Checked and found faithful: round 2 §3 (the reason alone in a white card with the primary
dimension's token, locked form only, a picked program shows its own reason); round 2 §4 (rows as
pieces in the primary dimension's face, ledge and `on` ink, which equals the lab's
`--d-second-ink` for all six families; glyph left, chevron right; ranking order; locked rows flat,
grey and last; the recommended program is never a row); round 4's free block through
`programScreen.freeBlock` (the fallback and `revision` hold the new line); intensity words on every
locked-form row as the lab draws them; the live form's lock and pinned "Continue my program"; the
done-action sheet's contents, read by `completion.actionId`; upcoming actions never shown (§4.7).

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | note | §4.2 States, row `error` | "`Copy.chrome`'s generic error heading and its retry label" | F3 names them `chrome.genericErrorState.heading` and `chrome.retryCta` (spec 04 l. 116) | Use those paths |
| 2 | note | §4.2 States, access `pending` | No lock and no foot until the store answers shows stages 2 to 4 unlocked for a moment to a free user. Nothing becomes openable (later tiles are inert), so it is harmless | M §4.7 "never a guess" | Acceptable as built; if the device pass shows a flash, hold the rows on their skeleton while `access(6) === 'pending'` |
| 3 | note | §7 copy gaps `tileDone`, `tileCurrent`, `tileLater` | S1 names the same three lines `tileDone`, `tileToday`, `tileLater` | 07 §4.14 | Both slices use `tileCurrent` for "Action {n} of {total}, today's" so wave 4 lands one set |

---

## 11 Me (S4)

**Verdict: ready with fixes.** Must fix 0, should fix 1.

Checked and found faithful: D §13 top to bottom (identity card with the three tiles, confirm row,
graph with gains in success green and the ghost only once a score moved, the three lines on today's
scores, the kept letter only once opened, the three settings on the tab, Manage for a subscriber,
Sign out and Delete as two equally quiet links); calls 24 to 28 and 37 to 39; "From tomorrow
morning" on the day of a change; Turn on and Open settings by permission (as the lab: shown whenever
undetermined); the unconfirmed or guest sign-out with Cancel as the main button and Sign out quiet
and red; delete with Cancel main, the store warning for `premium`, back to Welcome by F4; the clock
sheet's two forms match the lab's `morning` and `evening` branches, including the skipped write on
an unchanged morning. Every `Copy.me` leaf named exists in `studio-gp/schemaTypes/pages/profile/me.ts`.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | should fix | §5.1 case 2: "a config dimension missing from `scores` throws" | `meModel` runs at render. A throw takes down the Me tab, and with it Sign out and Delete, for exactly the profile the bug analysis suspects (stored keys that do not match the config's ids). Wrong behaviour for a user, not just a failed check | §5.3 "or they did not match the config's ids"; §4.2 keeps Sign out reachable on error | `meModel` returns `kind: 'error'` when `scores` is non-null but lacks a config dimension (the error state with the account foot, §4.2). Case 2 asserts `kind === 'error'` for that input and `full` for scores with zeros. Nothing in `meModel` throws |
| 2 | note | §4.2 `error`, `Copy.chrome.retry`; gaps `errorHeading`, `errorBody` | F3 has `chrome.genericErrorState` and `chrome.retryCta` | spec 04 l. 116 | Use F3's; drop the two gaps |

---

## 12 Notifications (S5)

**Verdict: ready with fixes.** Must fix 0, should fix 1.

D §10 rule by rule: at most two a day (`sentToday` from the device list's passed items of the key,
`useCanRemindLater` counting passed and pending, the pulled card straight to Active); the long-absence
taper (F2's planner, the 16-day walk); the purchase sequence anchored on slot 5's `dayKey` through
`sequenceAnchor`, scheduled in the pass that sees action 5 land; who gets it (never bought, from the
store's history; a lapsed subscriber hears nothing; offers gate only the price notice); what each
tap opens (relies on F4's `handleNotification` as §6 states, matching the lab's `tapNote`); each goes
out once (`diffPlan` drops a purchase type already passed, case 6). All hold.

Privacy: I ran the spec's rule (whole-word, case-insensitive) over the 18 notification and ask lines
in `v1-revision-lab-data.js` against all 147 program names, stage themes and action titles: no clash.
The rule correctly checks names, not the generic words "program" and "stage", which the owner's own
lines use (`day1` "Stage 2 is ready...", `day7` and `stillHere` "Your program...") and which the CMS
description allows ("Never the program, the stage theme or an action"). A builder must not add
"program" or "stage" to `PARTNER_WORDS`.

`expo-notifications` 57.0.21, read in `good-partner/node_modules/expo-notifications/build/`: the
`DATE` trigger with `date` and optional `channelId`; `getLastNotificationResponse()` and
`clearLastNotificationResponse()` are synchronous (the async forms are deprecated);
`DEFAULT_ACTION_IDENTIFIER`; category ids must not contain `:` or `-`; the `opensAppToForeground`
sentence is quoted exactly; `registerTaskAsync` runs through `expo-task-manager`, which is not
installed. "Scheduling an identifier already pending replaces it" is native behaviour the typings do
not state; the diff never relies on it (it cancels then schedules). One claim does not hold, below.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | should fix | §4.3 and §3 "Kept": the handler `{ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, ... }`, "banner and list in the foreground" | On Android `shouldPlaySound: false` stops the drop-down alert showing at all, so the foreground banner the spec promises does not appear there | `Notifications.types.d.ts` above `interface NotificationBehavior`: "On Android, setting `shouldPlaySound: false` will result in the drop-down notification alert **not** showing" | Set `shouldPlaySound: Platform.OS === 'android' ? PLAY_SOUND : false` (iOS silent in the foreground as written, Android shows its banner), and add the Android foreground banner to §12's device pass |
| 2 | note | §5.5 privacy | See the paragraph above: the check is right to match names only | `studio-gp/schemaTypes/pages/paywall/offer.ts` 127 | Add one sentence to §5.5 saying the generic words are allowed on purpose |

---

## Across these four specs

1. **F4's spec (`06-shell.md`) is not in the tree**, so several things these slices rely on cannot
   be checked against a spec: the row resets on One more today and on a swap (S1 §4.7, §4.10b; F1
   says they are F4's), the device functions S1 requests in `utils/local/today.ts`, who mounts
   `DoneActionSheet` and `ClockSettingSheet`, `handleNotification`'s routing (S5 §6), and S4's three
   expectations of `useSettings`, `useAccount` and `useNotificationPermission`. Whoever writes or
   builds F4 must check these four specs' "relies on" lists.
2. **Copy paths for errors and loading** differ from F3 in S1, S2 and S4 (`chrome.retryCta`,
   `chrome.loadingLabel`, `chrome.genericErrorState`). Use F3's names everywhere.
3. **Tile labels**: one set of three gap keys for Today and the program screen (S2 note 3).

Contract clashes, for the reconciling reviewer, one line each:

- S1 amendment 1: four `utils/local/today.ts` functions F4's contract does not name.
- S1 amendment 2: the `waiting` gallery group belongs to S6, not S1.
- S2 amendment 1: who mounts `DoneActionSheet` (A §6.6 silent).
- S2 amendment 2: `StageRowProps` gives two locked looks by the presence of `intensityWord`.
- S2 amendment 3: no HUD back icon on `board`.
- S4 A1: `SpiderProps.gainText`.
- S5 A1: `useLaunchPricing()` in F4; S5 A2: `clearDeviceNotifications` awaited by F4's sign-out and
  delete.
- S1 §6: `SpiderProps.size` 92 on Today's strip, not A §6.5's 160 (the lab is 92).
