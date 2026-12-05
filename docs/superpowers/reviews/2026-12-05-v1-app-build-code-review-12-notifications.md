---
name: v1-app-build-code-review-12-notifications
description: Code review of slice S5 Notifications as merged into feat/v1-app (commits 5c19261..f003e82, merge 40d2753). Read before a fix round on components/notifications, utils/notifications or the two notification hooks.
---

# v1 app build: code review, S5 Notifications

Spec compliance: pass
Quality: changes needed

Diff `40d2753^1..40d2753` (11 commits, 27 files, docs excluded), read against amendments §0 and §10,
spec review features A "12 Notifications (S5)" and "Across these four specs", the spec
`2026-12-05-v1-app-build-12-notifications.md` with its "As built", Arch §3 and §4.1, the shell's
`nav.tsx` (`handleNotification`, `hold`, `HOLD_MS`), `nav-rules.ts` (`planNotification`),
`use-sign-out.ts` (`localTeardown`), `use-delete-account.ts`, `app-shell.tsx` (the foreground
listener, the dead-session path) and the `expo-notifications` 57 sources (JS build and the iOS and
Android emitter modules).

What holds. The four exported hooks and `NotificationsHost` keep the stubs' shapes. Today's
`use-today-flow.ts` and the Me tab call them unchanged. `clearDeviceNotifications` is real, and F4's
`localTeardown` awaits it for sign-out, delete and the dead session. `diffPlan` follows §5.2 rule by
rule: passed means `fireAt <= now`, wanted is cleaned in the stated order, and a purchase type already
passed is dropped. `pruneDeviceList` keeps the latest passed item of each purchase type for good, so
"each goes out once" survives pruning. The gate waits on loop, entitlements, the permission query and,
only when anchored, the store offer. Ids carry the real instant, so a time-zone change cancels and
sets again. The A1 ruling is followed (`useStoreOffer`). The offers row is F5's `PickRow kind="check"`
as ruled. Copy comes only from `useCopy` or `copy-gaps/notifications.ts`, and the three clock gaps
have the same keys and words as `today.ts` and `me.ts`. Taps are drained from passive effects
and the AppState callback, never a layout effect. The drain routes by `readLoop` at the moment of the
drain. **Ownership:** all 27 files are on §7's list. `utils/loop/notification-plan.ts` is untouched (its
last commit is F2's `772a797`). The `@/` imports in the six pure modules are `import type` only.
`expo-task-manager` is absent. **Checks:** I ran all six. ask-rules 4, device-list 6, diff-plan 12,
plan-device 12, privacy 5 and tap-rules 8 all pass. Each asserts concrete ids, counts or routes and
would fail if its rule broke. The 35-day and 16-day walks drive `wantedPlan`, `diffPlan` and the prune
through a scripted device. The privacy case reads the real lab export (more than 100 names) and the
real `COPY_FALLBACK` lines.

| # | Severity | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `utils/notifications/device.ts` 131 to 135 (`clearAll`); `listener.ts` 13 to 29; `device.ts` 103 (the payload's `data`) | Sign-out, delete and the other-user clear cancel what is **scheduled** but leave what was already **delivered** in the notification centre. The payload carries no user. The listener accepts any response, and it writes the Not today record even after `clearAll` has removed it. A tap or an action on the last user's delivered notification then acts on whoever is signed in now, as long as the day key matches. | A shared phone. A's evening check (key D) arrives at 20:00 and stays in the shade. A signs out at 20:30. B signs in, and B's card for D is waiting or active. Someone presses **Not today** on the old notification: `push` writes `{ key: D }`, the drain finds `routeTap` → `notToday` (same key, open card), and `nav.handleNotification('evening', 'notToday')` closes **B's** day with no notice. **Did it** on the same notification hands B the `didIt` intent and raises B's Feedback. | In `clearAll`, also call `Notifications.dismissAllNotificationsAsync()` (wrapped in `safely`). Also put the user id in `content.data` (`uid`). Have `readResponse` carry it, and have the drain treat a tap whose `uid` is not the signed-in user's as `ignore`. That covers a notification delivered between the clear and the dismissal, and one acted on from the lock screen. Add a tap-rules case for it. |
| 2 | minor | `listener.ts` 8, 37 to 40; `use-notification-taps.ts` 32 to 37 | The tap queue has no age limit. A tap waits until the loop is ready, however long that takes, and then goes to the nav. The nav's own rule drops a held tap after `HOLD_MS` (10 s) so that the app never jumps somewhere long after the tap. S5's queue gets around that rule, because the nav only sees the tap once it can act on it. | Cold start from a `day1` tap while offline: the loop errors and the user reads Today from cache or waits. Minutes later the network returns, a foreground refetch makes the loop ready, and the app suddenly opens the paywall. | Stamp each queued tap with its arrival time. In the drain, drop `open` and `didIt` taps older than the nav's `HOLD_MS`. A `notToday` already has its stored record. |
| 3 | minor | `use-notification-taps.ts` 46, 48 to 59 | The stored Not today record is removed by **any** ignored tap in the drain, even when the ignored tap is a different one (an old evening's Not today). The record also has no owner (see #1). A record that stands because the first write failed is sent again on each foreground, as §4.5 says. Each resend also runs the nav's `closeSheets()`. | The app is backgrounded. Yesterday's evening notification gets Not today (ignored, next day) and today's gets Not today. Both land before one drain, and the ignored one's `removeNotToday()` deletes today's record. If today's `actions.notToday` write is then cut short, it is not redone. | Remove the record only when the ignored tap's key equals the record's key. Give the record the user id. Optionally skip the resend while a `notToday` from this session is still in flight. |
| 4 | minor (a suspicion in production; certain in dev) | `components/notifications/use-notification-sync.ts` 111 to 124 | The pass plans from the **render's** `loop` (`now`, `key`, `view`), captured when `pass()` is called, and prunes by `inputs.loop.key`. Its own clock is `Date.now()`. That goes against §0.4 ("anything that decides after an `await` reads the query cache"). It also ignores the dev clock offset that `loop.now` includes. In production this is very likely harmless: the shell's `bumpClock` on foreground triggers a sync render well inside the 300 ms debounce. But if that render ran late, the prune would use yesterday's key and drop today's passed morning. `sentToday` would then read 0 and allow a reminder and an evening as well (three in a day). In dev builds with the door's clock offset, `fireAt` is computed in offset time while "passed" is judged in real time, so stills and device runs disagree. | Dev: offset +3 days. A tester sees `day1` planned "tomorrow". It is scheduled three days into the future in real time, and it never counts as sent in the list while the offset stands. | In the job, build the inputs from `readLoop(qc, userId)` (as the taps do) and take `nowEpoch` from `nowDate().getTime()`. Or at least prune with `dayKey` computed from the same instant the diff uses. |
| 5 | minor (a suspicion) | `components/notifications/ask-sheet.tsx` 42 to 43 | `AskSheet` stays mounted between asks. `draft` is never reset when the sheet opens again. If a time was typed and the sheet closed without the field committing (`onDraft(null)` runs only in `commit`), the second ask names its button, and stores, the first ask's typed time. The host resets `time` on opening but cannot reach `draft`. | First ask: the user types "21", then taps the scrim (counted Not now). Second ask, next day: the button reads "Remind me at 21:00" although the clock shows 9:00. | Reset `draft` to null when `open` turns true, with the same set-state-in-render pattern `useAskHost` uses. Or key the sheet's content on each opening. |
| 6 | minor | `device.ts` 95 to 110; `use-notification-sync.ts` 120 to 123 | A schedule call that fails is swallowed, but the item still goes into `next` as pending. With `pendingIds` known, the next pass schedules it again (good). If the system read also fails on a later pass, the stored list stands in for what is pending. Once its time passes, the item counts as **sent**: in `sentToday`, and, for a purchase type, in `sentTypes` for good. | `scheduleNotificationAsync` fails for `day1` (a transient native error), then `getAllScheduledNotificationsAsync` fails at the next open. `day1` is recorded as gone out and is never offered again. | Have `apply` return the ids that failed. Leave those ids out of `next`. |

## The points the builder asked about

- **`cancelAllScheduledNotificationsAsync` in one helper with two callers.** Sound. §4.2 already names
  the host's other-user check as a caller of the clear. Only the halt is different: `prepareDevice`
  must not halt. The acceptance grep should read "only inside the clear helper, reached by
  `clearDeviceNotifications` and `prepareDevice`". That helper is also where #1's dismissal belongs.
- **The halt flag.** Sound. I traced the queue. A pass that is running when the clear is asked for
  finishes `apply`, skips its write, and then `clearAll` (queued after it) cancels everything. A pass
  queued later returns at its first check. A debounced timer that fires after the host unmounts reads
  `live` false. `prepareDevice` lifts the halt synchronously, but its job (owner check, load) is queued
  after any clear. No current caller leaves a signed-in host halted: `signOut` is `scope: "local"` and
  does not throw, and delete clears only after `deleteAccount` succeeds.
- **How a stored Not today is sent.** Routing by `readLoop` at the drain is right (§0.4). "Once per
  drain, again each foreground while it stands, dropped when its day has passed or the day is closed"
  matches §4.5 read as a whole. The defects are #3 and the missing owner in #1.
- **`apply` cancelling an id before scheduling it.** Fine. It costs one native call per item set, and
  nothing relies on undocumented replacement.
- **`onRemind(t)`.** Fine: `AskSheet` is internal, and the stored time is the one the button names.
  But see #5.
- **Two AppState subscriptions.** Fine. Each is made once per host mount and removed in its cleanup.
  The host's listeners run before the shell's (child effects register first). That is harmless: the
  sync is debounced past the shell's `bumpClock`, and the drain reads `readLoop`, which uses
  `nowDate()` and not the bumped wall.
- **Six plan scenarios.** Required by amendments §0.3 (one fixture per scenario). The still id
  `notifications · the plan` becomes six ids with that stem, as "As built" records.

## Could not verify from reading

- Real delivery at the planned minutes on both platforms. The banner in the foreground, on Android
  with `shouldPlaySound` true. Categories surviving a relaunch.
- Whether a Not today pressed with the app backgrounded runs the React render and passive effect
  that drain it before iOS suspends the app. With the app killed, whether `getLastNotificationResponse`
  returns the background action at the next launch.
- Whether Android leaves the evening notification in the shade after a background action
  (`opensAppToForeground: false`). If it does, Did it can follow Not today on the same notification.
  The code dismisses nothing.
- Whether the native last response (held in the emitter module's memory on both platforms) survives
  `reloadAppAsync`. If it does, a tap handled by the listener before a sign-out reload would be read
  again at the next host mount. The new JS context's `seen` set is empty, and only the mount path
  clears it. Calling `clearLastNotificationResponse()` in `push` would rule this out.
- The system prompt after "Remind me at", and on Android 13 the prompt appearing only after the
  channel. The cold-start tap for each type reaching the nav inside its 10 s hold.
- The gallery stills: they were type-checked only and never drawn.

---

## Re-review of fix round 1

Fix diff `f003e82..9baad9f` (6 fix commits and the as-built note), read against the six findings above. I ran
`tap-rules.check.mjs` (12 pass) and `diff-plan.check.mjs` (13 pass). The fix round changes no file under
`src/hooks/`, so the exported shapes of `useNotificationAsk`, `useCanRemindLater`, `useNotificationPermission`
and `NotificationsHost` are as before. `clearDeviceNotifications(): Promise<void>` is also unchanged.
`utils/loop/notification-plan.ts` is untouched: its last commit is still F2's `772a797`.

Spec compliance: pass
Quality: approved

| # | Verdict | What I checked |
| --- | --- | --- |
| 1 | fixed | `clearAll` now also calls `dismissAllNotificationsAsync` (wrapped). Both the sign-out or delete path and `prepareDevice`'s other-user path reach it. Every scheduled item carries `data.uid`. `readResponse` reads it, and an empty or missing uid becomes null. `routeTap` returns `ignore` when the uid is not the signed-in user's, and when an action (Did it or Not today) has no uid. A plain tap with no uid still opens. The A-then-B scenario is now a check case (Not today, Did it and an open for another user, and a null session, are all ignored). The stored record carries `uid`. `recordFate` removes a record with no owner or another user's. `push` clears the native last response for every response it handles. **Regressions looked for.** (a) A legitimate tap wrongly ignored: `userId` is the render's `useAuth` value, read through the effect event when the drain runs, and the drain is gated on `readLoop(...).ready`, which needs a user. On a cold start the host only mounts in the home scene, which needs a session. So no tap is judged against a null user. (b) A tap on a notification set before this fix: see the first note below. (c) A user id read at the wrong moment: the drain's `userId` and its `readLoop(qc, userId)` come from the same render, so they agree. |
| 2 | fixed | The queue entries are now `{ tap, arrivedAt }`. `tapExpired` drops an `open` or a `didIt` more than `TAP_MAX_AGE_MS` (10 s) after it reached JS, and never a `notToday`. It is checked at the boundary (10 000 kept, 10 001 dropped). `arrivedAt` is stamped in `push`, at the cold-start read or when the listener fires. A tap waiting on a ready loop is not taken from the queue, so it expires only when a later drain finds it too old. That is the nav's 10 s rule applied once: no tap is dropped that the nav itself would have held and delivered. |
| 3 | fixed | The ignored-tap branch no longer touches the record. `recordFate` decides `send`, `keep` (already sent in this drain) or `remove` (another day, a closed or done card, another user, or no owner), through `routeTap`, so the rule is in one place. As the builder says, the new check covers `recordFate` but would not have failed on the old loop. That is acceptable: the loop no longer holds any rule. |
| 4 | fixed | Inside the queued job the pass now reads `readLoop`, `readStoreOffer`, the entitlements (through `readLoop`) and the permission from the cache. It applies the same `gateOpen` as the render, then plans, diffs and prunes on `nowDate()`. That is the clock `readLoop` uses (dev offset included), so the prune key and "passed" agree. Only `lines` still come from the render, which is harmless. A failed gate returns without writing, so the device keeps what it holds. |
| 5 | fixed | `AskSheet` resets `draft` to null when `open` turns true, with the set-state-in-render pattern, before the button's `named` is computed. The field's own text unmounts with the `Sheet` content between openings, so nothing typed survives. |
| 6 | fixed | `apply` now gets `null` from `safely` on a failed schedule (it used to get `""`) and returns those ids. `keptAfterApply` leaves them out of the list before the prune. The new check case shows a failed `day1` is not counted as sent with `pendingIds: null`, and is scheduled at the next pass. An item set again that fails after its cancel drops out of the list and is scheduled at the next pass. |

**Introduced by the fixes.** No defect. Two notes:

- A notification scheduled by the first S5 build (before `data.uid`) has an id and words that are
  unchanged, so `diffPlan` never sets it again. If it is an evening notification, Did it and Not today
  on it are now ignored until it fires and the next one carries a uid. No such build has shipped. This
  affects only dev devices that ran the first S5 build. Nothing to fix.
- With the 10 s age limit, a cold start whose loop takes longer than 10 s to be ready now loses a Did
  it or a plain tap. The app still opens, but the intent or the routing does not happen. That is the
  nav's own rule, which was the point of finding 2. It goes on the device-pass list next to the 10 s
  hold.
