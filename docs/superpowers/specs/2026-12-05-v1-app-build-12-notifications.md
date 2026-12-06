---
name: v1-app-build-12-notifications
description: Build spec for slice S5 Notifications of the v1 app build (wave 3). The planner wired to the device: the pure diff between what is set and what is wanted, the list the device keeps, scheduling, categories and the evening actions, the response listener and cold start, the ask at the first "I'm on it" with its two tries, the permission hook, the purchase sequence and what each tap opens. Read before building or reviewing anything under components/notifications, utils/notifications or the two notification hooks.
---

# v1 app build 12: Notifications (S5)

Wave 3, cut from `feat/v1-app` after F4 merges. Worktree `.claude/worktrees/v1-notifications`, branch
`feat/v1-notifications`, commit scope `notifications`. Paths are relative to `good-partner/src/`
unless they start with `good-partner/` or `docs/`. "Arch" is
`docs/superpowers/specs/2026-12-05-v1-app-build-00-architecture.md`, "D" the design, "M" the data
model.

## 1. Goal and scope

When this slice is done:

- Every open of the app and every change of the user's state runs F2's `notificationPlan` and makes
  the device hold exactly that plan: what is no longer wanted is cancelled, what is new is
  scheduled, what is unchanged is left alone. A user who never opens the app again gets what the
  last run set, and nothing more (D §10.1, "The plan is what the last run of the app set").
- The device keeps a list of what it set (type, day key, time, text). Passed items in it are what
  "went out": they feed `sentToday` (at most two a day), the purchase sequence's `sent` (each
  reminder goes out once), and `useCanRemindLater`.
- The nine notifications carry their words from `Copy.today.notifications` and
  `Copy.paywall.reminders`, one line, no title (traceability §6.7 row 38). A check proves the
  fallback lines name a time or a moment only.
- The evening notification has two actions. **Did it** opens the app and hands Today the `didIt`
  intent. **Not today** records the closed day without opening the app, and is synced through the
  shell at the next chance; one constant makes it open the app instead.
- A tap on any notification reaches `nav.handleNotification`, whether the app was running, in the
  background or killed.
- The ask: at the first "I'm on it" Today calls `useNotificationAsk().ask()`. The host raises the
  time sheet (the clock at the user's morning time, 9:00 by default, and the unticked offers box);
  "Remind me at 9:00" stores the time and the box and raises the system prompt; "Not now" is
  counted, and the sheet is offered once more at the next "I'm on it", then never.
- `useNotificationPermission` reports and requests permission and opens the system's settings, for
  the ask, Today and the Me tab.
- Signing out or deleting the account leaves nothing scheduled (Contract amendment A2).

**Out of scope, and whose it is:** the rules themselves (`utils/loop/notification-plan.ts`, F2);
Today's sheets, the "I'm on it" flow, Later today and the `notificationsOff` line (S1); the Me tab's
time sheets, offers switch and "Turn on notifications" row (S4, through this slice's hooks); what
`nav.handleNotification` does once called, the paywall stamp, the `didIt` intent (F4); the paywall
screen (S6); `docs/**` updates (wave 4).

## 2. Sources

Precedence as Arch §2: the owner (FB 26 for the purchase sequence), then the lab as built, then D and
M, then `docs/product/specs/today-spec.md` "Notifications v2" for wording as held in the CMS.

| Source | What it gives this slice |
| --- | --- |
| D §10.1, §10.2, §10.3 | The daily three, the long-absence taper, at most two a day, the evening actions, privacy, the ask, the purchase sequence, what a tap opens |
| M §3.1 (`morning_time`, `evening_time`, `offers_opt_in`, `notification_asks`), §3.4 (`remind_at`, `on_it_at`, `closed_by`), §4.9 | The inputs, and "the device keeps the list it last set" |
| Handover "Slice 6 as built", "Round 3 and the final build" | Nine notifications, FB 26 over the first brief, `EVENING_FLOOR`, `MORNING_DAYS`, `LAST_CALL_DAY` |
| `docs/design/ledge/v1-revision-loop.js` | `notificationPlan`, `sequenceAnchor`, `purchaseSequence`, `notificationOpens`, `canRemindLater` (ported by F2; this slice calls them) |
| `docs/design/ledge/v1-revision-lab.js` | `derive` (lines 113 to 131: how the planner's inputs are assembled), `s.planned`, `plannedOf`, `advance`, `s.outbox` (lines 173 to 182: the frozen plan and what went out), `proceed`, `finishAsk`, `HANDS.askYes`, `askNo`, `sys`, `tapNote`, `imOnIt` (lines 583 to 678), `sheetFor` branch `"ask"` (lines 331 to 337) |
| `docs/design/ledge/v1-revision-notifications.js` | `textOf` (the line, with `{date}` filled), `lockShot`, `table`, `OPENS` (what a tap opens) |
| `docs/design/ledge/parts.js` | `sheetR1`, `timeStepR1`; the lab's `pick(…, "check")` and `mainBtn`, `linkBtn` for the ask sheet |
| Traceability §6.7 | Rows 32 to 38: each built as its default |
| Arch §12 rows 7 and 17 | The one-constant fallback for Not today; the one-condition safe form for guideline 4.5.4 |

## 3. What exists

D0 deletes all of these; read them with `git show master:good-partner/src/<path>`.

| Old file | Kept | Cut |
| --- | --- | --- |
| `utils/notifications/schedule.ts` | `setNotificationHandler` at module scope (banner and list in the foreground, no sound, no badge); the Android channel created inside `try`/`catch` because a missing native module throws synchronously at import; permission read and request with `canAskAgain`; the serial promise queue (last caller wins); cancelling on sign-out | `ReminderSettings`, the AsyncStorage preference, `nextReminderDates`, cancel-all-then-rebuild (replaced by the diff), the title line |
| `utils/notifications/reminder-dates.ts`, its check | Nothing; F2's planner replaces it (M §5) | All |
| `hooks/use-reminder.ts` | Three lessons, now rules here: never sync while the inputs are unknown (that cancels a live plan with nothing to re-arm it); re-read permission when the app comes to the foreground; a refused-to-granted change re-plans | Everything else |
| `components/reminder-card.tsx` | `Linking.openSettings()` as the way to the system's settings | Everything else (the Me tab is S4's) |

Kit used as it is: `Sheet` (`components/sheet.tsx`), `Button`, `Link`, `Ledge`, `SelectMarker`
(`components/ui/select-mark.tsx`), `ThemedText`, F5's `ClockStepper` and `SheetHeader`,
`utils/fill.ts`, `utils/haptics.ts`. F2: `utils/loop/{notification-plan,time,day-key,types}.ts`.
F4: `useLoop`, `useSettings`, `useEntitlements`, `useAppNav`, `useCopy`. F1:
`updateProfile`, `profileQueryKey`. No new dependency: there is no `expo-task-manager`, and none is
added (Arch §3.10).

**The installed API** (`expo-notifications` 57.0.21, read under `node_modules/expo-notifications/build/`):

| Need | Call |
| --- | --- |
| A one-off time | `scheduleNotificationAsync({ identifier, content, trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId } })`. Scheduling an `identifier` that is already pending replaces it |
| What is pending | `getAllScheduledNotificationsAsync()` (each `.identifier`) |
| Cancel one | `cancelScheduledNotificationAsync(identifier)` |
| Actions | `setNotificationCategoryAsync(id, actions)`; each action `{ identifier, buttonTitle, options: { opensAppToForeground } }`. A category id must not contain `:` or `-`. Content carries `categoryIdentifier` |
| A tap or an action | `addNotificationResponseReceivedListener`; `response.actionIdentifier` is `DEFAULT_ACTION_IDENTIFIER` for a plain tap |
| Cold start | `getLastNotificationResponse()` (sync) and `clearLastNotificationResponse()` |
| Android | `setNotificationChannelAsync(id, { name, importance })`. On Android 13 and later the permission prompt does not appear until a channel exists, so the channel is made before any request |
| Background | `opensAppToForeground: false`: "If false and your app is killed (not just backgrounded), NotificationResponseReceived listeners will not be triggered". `registerTaskAsync` needs `expo-task-manager`, which is not installed, and on iOS covers pushes only |

The iOS limit of 64 pending local notifications is far above the plan: at most 2 for today, 9
mornings and the last line (12), or 4 purchase reminders and the price notice (5). The diff still
caps what it schedules at `MAX_PENDING` (60), earliest first.

## 4. What is built

### 4.1 From plan to device, one pass

`useNotificationSync()` (in `components/notifications/`, called by the host) runs this pass:

1. **Gate.** Run only when all of these hold: `loop.status === 'ready'`; `entitlements.loading` is
   false; permission status is known; and, when `sequenceAnchor` is not null, launch pricing is not
   loading. Otherwise do nothing: the device keeps what it holds (the lesson from `use-reminder`).
2. **Read the list** the device keeps (§4.2) and, through `device.pendingIds()`, the identifiers the
   system reports pending (null when the call fails).
3. **Plan.** `wantedPlan(...)` (§5.1) assembles the planner's input exactly as the lab's `derive`
   does and returns `PlanItem[]`:
   `now: loop.now`, `key: loop.key`, `view: loop.view`, `row: loop.row`, `settings: loop.settings`,
   `enrolledOn: loop.run.enrolledOn` (no run: the plan is empty), `allowed: permission === 'granted'`,
   `sentToday: sentToday(items, nowEpoch, loop.key)`, and `lock` from
   `sequenceAnchor({ view, completions: loop.run.completions, everPurchased: entitlements.everPurchased })`:
   null when the anchor is null, else `{ anchorKey, offers: settings.offers, launch, launchEnds, sent: sentTypes(items, nowEpoch) }`.
   With `REMINDERS_NEED_OFFERS` true (default false) the lock is also null while offers are off:
   Arch §12 row 17's safe form, one condition in the caller.
4. **To the device's terms.** `toDeviceItems(plan, lines, { fireAt, longDate })`: each item gets its
   body (`textOf`), its `fireAt` (`fromWall(at).getTime()`, real epoch ms, so a time-zone or
   daylight-saving change gives a new id and is set again), its category (`evening` for the evening
   one, none otherwise) and its id (`itemId`).
5. **Diff.** `diffPlan({ items, pendingIds }, wanted, Date.now())` (§5.2) returns what to cancel,
   what to schedule and the next list.
6. **Apply,** in this order: cancel each id; schedule each item; write the next list (pruned,
   §5.3) and publish it to the in-memory snapshot `useCanRemindLater` reads. Every native call is
   wrapped: a failure leaves the pass degraded, never thrown.

**When it runs:** on mount; whenever the signature of the wanted list changes (its ids and bodies,
joined), which covers every state change (`onIt`, `remind`, `notToday`, `didIt`, `oneMore`, swaps),
the morning boundary (`loop.key`), a setting changed on the Me tab or the ask, permission changing,
a purchase or lapse, and a CMS line changing; and when the app returns to the foreground. Passes are
debounced by `SYNC_DEBOUNCE_MS` (300) and run one at a time through `device.queue` (the old serial
queue: the last pass wins).

**Payload.** Each scheduled notification carries `content: { body, data: { type, key, date? },
categoryIdentifier?, sound: PLAY_SOUND ? 'default' : undefined }` and no `title`. The trigger is
`DATE` at `fireAt` with `channelId: CHANNEL_ID`.

### 4.2 The list the device keeps

`utils/notifications/device-store.ts`, AsyncStorage key `gp.notifications.device`:
`{ v: 1, userId, items: DeviceItem[] }`. Read once by the host on mount into the in-memory snapshot,
then written after every pass. A list that fails to parse, has another version or belongs to another
user reads as empty (§5.3); the next pass then cancels every pending id it does not want, which also
clears the old app's pending reminders on the first run of this build.

`clearDeviceNotifications()` (in `device.ts`): waits for the queue, cancels everything pending,
removes the stored list and the pending Not today record. Called by F4's sign-out and delete account
(amendment A2) and by the host when the signed-in user id differs from the stored list's.

### 4.3 Categories, channel and the foreground

At module scope in `utils/notifications/device.ts`: `setNotificationHandler` returning
`{ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }`.

On host mount, and again when the words change:

- `ensureChannel(name)`: Android only, `CHANNEL_ID` `daily-reminder` (the old id, so the existing
  channel is renamed rather than orphaned), `importance: DEFAULT`, name from
  `CopyGaps.notifications.channelName` (§7). Idempotent; also called by `request()` before any
  permission request.
- `registerCategories({ didIt, notToday })`: category `evening` with two actions, `didIt`
  (`buttonTitle: Copy.today.notifications.eveningDidIt`, `opensAppToForeground: true`) and
  `notToday` (`buttonTitle: Copy.today.notifications.eveningNotToday`,
  `opensAppToForeground: NOT_TODAY_OPENS_APP`, default false).

### 4.4 The words

| Type | Line | Fill |
| --- | --- | --- |
| `morning`, `reminder`, `evening`, `stillHere` | `Copy.today.notifications.<type>` | None |
| `day1`, `day3`, `day7`, `day30` | `Copy.paywall.reminders.<type>` | None |
| `launchEnding` | `Copy.paywall.reminders.launchEnding` | `{date}`: the item's `date` (`launchEnds`) as a long date, `Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', timeZone: 'UTC' })` over `Date.UTC` of the key |
| Evening actions | `Copy.today.notifications.eveningDidIt`, `.eveningNotToday` | None |

`linesOf(copy)` maps the nine types to their lines; `textOf` fills with `fill()`. No line is ever
built from an action, a program, a stage or a name.

### 4.5 Taps, actions and cold start

**Module scope** (`utils/notifications/listener.ts`, imported by the host module, so it runs when the
bundle loads): `addNotificationResponseReceivedListener` pushes each response into an in-memory queue
and notifies subscribers. A `notToday` response is also written at once to AsyncStorage
(`gp.notifications.notToday`: `{ key, at }`) so that a write cut short by the system suspending the app
is redone at the next open.

**On host mount:** `getLastNotificationResponse()`; if present it joins the queue, then
`clearLastNotificationResponse()`. Responses are de-duplicated by `tapId` (the request identifier,
the action and the delivery date), so the listener and the last response never act twice.

**Draining:** the host takes the queue only when `loop.status === 'ready'` and
`entitlements.loading` is false (the routing reads both), oldest first, through `routeTap` (§5.4):

| `routeTap` result | The host does |
| --- | --- |
| `{ kind: 'open', type }` | `nav.handleNotification(type)` |
| `{ kind: 'didIt' }` | `nav.handleNotification('evening', 'didIt')` |
| `{ kind: 'notToday' }` | `nav.handleNotification('evening', 'notToday')`, once per record per session |
| `{ kind: 'ignore' }` | Nothing; a stored Not today record is removed |

The stored Not today record is removed once `loop.key` has moved past its key or `loop.row.state`
is `closed`. While it stands, each drain (each foreground) may send it once more.

What each type opens is F4's, from `notificationOpens` (Contracts, §6): `today` for the daily
three and the last line; `paywall` for day 1 and the price notice; `return` for days 3, 7 and 30;
Today for a purchase reminder once the user is no longer locked out without a purchase (the lab's
`tapNote`).

### 4.6 The ask

**`useNotificationAsk()`** returns `{ due, ask }`:

- `due` = `askDue({ status, asks, profileLoaded })`: permission `undetermined`, the profile loaded,
  and `profile.notificationAsks < 2`.
- `ask()` opens the sheet through `ask-store` and resolves `'granted' | 'denied' | 'notNow'` when
  the user is done. Called while not due, it resolves at once: `'granted'` or `'denied'` from the
  status, else `'notNow'`. Called while the sheet is open, it returns the same promise.

Today (S1) calls it after Now or Later today is picked and before the card turns Active, exactly as
the lab's `proceed`, and then calls `actions.onIt(...)` itself.

**The sheet** (`components/notifications/ask-sheet.tsx`, presentational; rendered by the host from
the store). Lab still `sheet.notification-time`; `sheetFor` branch `"ask"`. Top to bottom:

| Element | Source | Behaviour |
| --- | --- | --- |
| `Sheet` | `accessibilityLabel`: `Copy.today.notifications.askTitle` | Any close (the close button, the scrim, a drag, Android's back) counts as Not now |
| `SheetHeader` | `title`: `Copy.today.notifications.askTitle` | |
| `ClockStepper` | `value`: the held time, starting at `settings.morning`; `step` 15; `avoid`: `settings.evening`; `accept`: `t => t !== settings.evening`; `labels` from the copy gap or `Copy` (§7) | Minus, plus, or typed on the number pad (D §10.2) |
| The offers row (`offers-row.tsx`) | Label `Copy.today.notifications.askOffers`; starts at `settings.offers` (false for a new user: unticked) | A soft grey `Ledge` with `SelectMarker` `round={false}`, as the lab's `pick(…, "check")`; `accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`; the kit's selection haptic |
| The framing line | `Copy.today.notifications.permissionLine`, `ThemedText` `meta`, centred | |
| Main button | `fill(Copy.today.notifications.askCta, { time: clock(held) })` | Follows the time as it is stepped or typed |
| A link | `Copy.today.notifications.askNotNow` | |

**"Remind me at {time}":** the sheet closes; `setMorning(held)` only if it differs from
`settings.morning` (a write stamps `morningChangedOn`, so an unchanged time must not); `setOffers(box)`
only if it differs; both not awaited, errors swallowed; then `await permission.request()`; resolve
`'granted'` or `'denied'`.

**"Not now" or any close:** the sheet closes; `updateProfile(userId, { notificationAsks: asks + 1 })`,
then `profileQueryKey` is invalidated; resolve `'notNow'`. A failed write still resolves.

Reduce Motion, dark theme and the screen reader are the kit's: `Sheet` fades under Reduce Motion and
is modal to the screen reader; every colour is a semantic token. Focus lands on the title when the
sheet opens.

### 4.7 `useNotificationPermission()`

`{ status, request, openSettings }`, over one react-query entry `['notifications', 'permission']`,
`staleTime: Infinity`, invalidated by the host on every return to the foreground.

- `status`: `granted` when the system says granted; `denied` when it says denied, or undetermined
  with `canAskAgain` false; else `undetermined`. While the query loads it reads `undetermined` and
  the sync gate (§4.1) waits on the query, not on this value.
- `request()`: `ensureChannel`, then if `canAskAgain` `requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })`;
  writes the result into the query; returns whether it is granted. Never throws.
- `openSettings()`: `Linking.openSettings()`.

### 4.8 `useCanRemindLater()`

`canRemindLater({ sentToday, scheduledToday })` (F2) over the in-memory snapshot of the list, with
`loop.key` and `Date.now()`: false once two are set for today's key, counting both what went out and
what is pending. Today checks it only for a pulled card (One more today) with permission granted, as
the lab's `imOnIt` does. Before the first pass of the session it reads the stored list loaded on
mount.

### 4.9 `NotificationsHost`

Renders nothing but the ask sheet. On mount: `ensureChannel`, `registerCategories`, load the stored
list, read the last response. Runs `useNotificationSync()` and `useNotificationTaps()`; subscribes
to `AppState` (foreground: invalidate permission, drain, re-run the pass). F4 mounts it once in the
home scene, where `Sheet`'s stage hooks resolve.

## 5. Rules and checks

Every module below is pure: it imports `@/…` only as `import type`, imports F2's modules and
`utils/fill.ts` by relative path with `.ts`, and has a `.check.mjs` beside it.

### 5.1 `utils/notifications/plan-device.ts`

```ts
export type NotificationLines = Record<NotificationType, string>
export function linesOf(copy: { today: { notifications: Record<'morning' | 'reminder' | 'evening' | 'stillHere', string> }
  paywall: { reminders: Record<'day1' | 'day3' | 'day7' | 'day30' | 'launchEnding', string> } }): NotificationLines
export function textOf(item: PlanItem, lines: NotificationLines, longDate: (key: DayKey) => string): string
export function itemId(type: NotificationType, key: DayKey, fireAt: number): string   // "gp.<type>.<key>.<fireAt>"
export function toDeviceItems(plan: PlanItem[], lines: NotificationLines,
  o: { fireAt: (at: WallMs) => number; longDate: (key: DayKey) => string }): DeviceItem[]
export function wantedPlan(i: { now: WallMs; key: DayKey; view: TodayView; row: DayRow; settings: Settings & { offers: boolean }
  run: { enrolledOn: DayKey; completions: { slot: number; dayKey: DayKey }[] } | null
  allowed: boolean; everPurchased: boolean; launch: boolean; launchEnds: DayKey | null
  items: DeviceItem[]; nowEpoch: number; remindersNeedOffers: boolean }): PlanItem[]
```

Check cases:

1. `linesOf` gives a non-empty line for each of the nine types.
2. `textOf` fills `{date}` for `launchEnding` only; a line with no placeholder comes back unchanged.
3. `itemId` is stable for the same inputs and differs by type, key and time.
4. `toDeviceItems` gives `category: 'evening'` to the evening item and none to the rest.
5. `wantedPlan`: no run gives `[]`; `allowed: false` gives `[]`.
6. An active card with `remindAt` gives the reminder; a passed morning for today's key in `items`
   makes `sentToday` 1, so a reminder and an evening together give only one of them.
7. A done-at-slot-5, free, never-purchased user gets `day1`, `day3`, `day7`, `day30` and no morning;
   `everPurchased: true` gets nothing.
8. `remindersNeedOffers: true` with offers off gives no purchase reminder; with offers on it gives
   all four.
9. A passed `day1` in `items` is passed to the lock as sent: `day1` is not wanted again.
10. **Thirty-five days, opened every morning** (the lab's `month` for "finishes stage 1, does not
    pay"): a loop of `wantedPlan`, `diffPlan` and "deliver what passed" over a scripted user who
    opens the app at 10:00 each day. `day1`, `day3`, `day7` and `day30` are each delivered once, on
    their mornings. With offers ticked and `launchEnds` set, the price notice is delivered once.
11. **Sixteen days away** after action 3: delivered are mornings on days 1 to 5, 7, 9, 11, 13 and the
    last line on day 15, and nothing after.

### 5.2 `utils/notifications/diff-plan.ts`

```ts
export type DeviceItem = { id: string; type: NotificationType; key: DayKey; at: WallMs
  fireAt: number /* epoch ms */; body: string; category: 'evening' | null; date?: DayKey }
export type DeviceSet = { items: DeviceItem[]; pendingIds: string[] | null }  // the stored list; what the system reports
export const MAX_PENDING = 60
export function diffPlan(set: DeviceSet, wanted: DeviceItem[], now: number):
  { cancel: string[]; schedule: DeviceItem[]; next: DeviceItem[] }
```

Rules: an item is passed when `fireAt <= now`. Pending is `pendingIds` when known, else the stored
items not passed. `wanted` is first cleaned: items at or before `now` dropped; a purchase type
(`day1`, `day3`, `day7`, `day30`, `launchEnding`) dropped when a passed item of that type is in the
set; duplicates by id dropped; then the earliest `MAX_PENDING` kept. `cancel` is every pending id
not in the cleaned list. `schedule` is every cleaned item that is not pending, or whose stored body
differs. `next` is the passed stored items followed by the cleaned list.

Check cases:

1. Nothing set, three wanted: three scheduled, nothing cancelled.
2. The same three wanted again: nothing scheduled, nothing cancelled.
3. One no longer wanted: its id cancelled, the other two untouched.
4. A pending id the list does not know (the old app's): cancelled.
5. A wanted item at or before `now`: neither scheduled nor in `next`.
6. **A passed purchase reminder is never set again:** `day3` passed in the set and wanted again
   at a later time (morning moved later that day): not scheduled, and `next` holds one `day3`.
7. The same id with a new body (a CMS edit): scheduled again, not cancelled.
8. A time-zone change: the same type and key with a new `fireAt`: the old id cancelled, the new
   one scheduled.
9. `wanted` empty (permission refused, purchase, end of program): every pending id cancelled;
   passed items kept in `next`.
10. `pendingIds: null`: pending is read from the stored list.
11. Seventy wanted: sixty scheduled, the earliest.

### 5.3 `utils/notifications/device-list.ts`

```ts
export function parseDeviceList(raw: string | null, userId: string): DeviceItem[]
export function serializeDeviceList(userId: string, items: DeviceItem[]): string
export function pruneDeviceList(items: DeviceItem[], now: number, todayKey: DayKey): DeviceItem[]
export function sentToday(items: DeviceItem[], now: number, key: DayKey): number      // passed, this key
export function scheduledToday(items: DeviceItem[], now: number, key: DayKey): number // pending, this key
export function sentTypes(items: DeviceItem[], now: number): NotificationType[]       // passed, each once
```

`pruneDeviceList` keeps pending items, passed items of today's key, and passed purchase types for
good (at most five). Check cases: `null`, malformed JSON, `v: 2` and another user's list all parse
to `[]`; a round trip returns the items; prune drops yesterday's passed morning and keeps a passed
`day1` from a month ago; `sentToday` and `scheduledToday` count by key and by `now`; with today's
morning passed and a reminder pending, `canRemindLater({ sentToday, scheduledToday })` is false.

### 5.4 `utils/notifications/tap-rules.ts`

```ts
export type Tap = { id: string; type: NotificationType; key: DayKey | null; action: 'open' | 'didIt' | 'notToday' }
export function readResponse(r: { requestId: string; actionIdentifier: string; date: number
  data: unknown }, defaultAction: string): Tap
export function routeTap(tap: Tap, now: { key: DayKey; view: TodayView }):
  { kind: 'open'; type: NotificationType } | { kind: 'didIt' } | { kind: 'notToday' } | { kind: 'ignore' }
```

`readResponse` takes `type` from `data.type` when it is one of the nine, else `morning` (an old
notification with no data opens Today); `key` from `data.key` when it is a day key, else null;
`action` from the action id (`didIt`, `notToday`, the default id or anything else as `open`); `id`
from the request id, action and date. `routeTap`: `didIt` on today's key with a card gives
`didIt`, otherwise `open` evening; `notToday` on today's key with a card gives `notToday`, otherwise
`ignore`; `open` gives `open` with its type. Check cases: one per branch, including a Did it tapped
the next morning (opens Today, no intent) and a Not today on a done card (ignored).

### 5.5 `utils/notifications/privacy.ts`

```ts
export const PARTNER_WORDS: readonly string[]   // partner, wife, husband, girlfriend, boyfriend, spouse
export function privacyProblems(line: string, names: string[]): string[]
```

A problem is: a placeholder other than `{time}` or `{date}`; any of `PARTNER_WORDS`; or any name,
matched whole-word and case-insensitive. Check cases: unit cases for each kind of problem and for a
clean line. Then the slice's acceptance check: **the nine notification lines and the two action
words of the `Copy` fallbacks** (imported the way F3's `constants/copy.check.mjs` imports them) give
no problem against the names in `docs/design/ledge/v1-revision-lab-data.js` (the CMS export: every
program `name`, every stage `theme`, every action title `t`), read with `fs` and parsed after its
`const R1_DATA =` prefix. If that file is gone, this case is skipped with a message (it goes with the
lab).

### 5.6 `utils/notifications/ask-rules.ts`

`askDue({ status, asks, profileLoaded }): boolean` and `MAX_ASKS = 2`. Check cases: undetermined
and 0 or 1 asks is due; 2 asks is not; granted or denied is not; no profile is not.

No timeline in this slice has more than two cues: the sheet's motion is the kit's.

## 6. Contracts

**Provided** (Arch §6.6, S5 row), tightened, not changed:

| Export | File | Tightening |
| --- | --- | --- |
| `NotificationsHost(): ReactNode` | `components/notifications/notifications-host.tsx` | Mounted once in the home scene; renders the ask sheet and nothing else |
| `useNotificationAsk(): { due: boolean; ask(): Promise<'granted' \| 'denied' \| 'notNow'> }` | `hooks/use-notification-ask.ts` | `ask()` resolves only after the system prompt answers; not due, it resolves at once from the status |
| `useCanRemindLater(): boolean` | `hooks/use-notification-ask.ts` (where F4's stub put it) | Counts both passed and pending items of today's key |
| `useNotificationPermission()` | `hooks/use-notification-permission.ts` | `denied` includes "undetermined but cannot ask again"; `request()` never throws |
| `clearDeviceNotifications(): Promise<void>` | `utils/notifications/device.ts` | New: amendment A2 |

**Consumed:** F2 `notificationPlan`, `sequenceAnchor`, `notificationOpens` (via F4), `canRemindLater`,
`fromWall`, `clock`, the types in Arch §6.3. F3 `useCopy` (`today.notifications`,
`paywall.reminders`). F4 `useLoop` (`status`, `now`, `key`, `run`, `view`, `row`, `settings`,
`profile`), `useSettings` (`settings.offers`, `setMorning`, `setOffers`), `useEntitlements`
(`loading`, `everPurchased`), `useAppNav().handleNotification`, and `useLaunchPricing` (amendment A1).
F1 `updateProfile`, `profileQueryKey`.

**What this slice relies on in `nav.handleNotification`** (F4's; stated so the reviewer can match it
against F4's spec): with no action it routes by `notificationOpens(type)` and, as the lab's
`tapNote`, goes to Today when the type opens a paywall but `sequenceAnchor` is now null; `return`
calls `openPaywall('reminder')`, `paywall` calls `openPaywall('gate')`. `'didIt'` goes to Today and
sets the `didIt` intent. `'notToday'` calls `actions.notToday('notification')` with no notice and no
change of region or screen. S5 has already checked the day key, so F4 need not.

## 7. Files

| File | Job |
| --- | --- |
| `utils/notifications/config.ts` | `CHANNEL_ID`, `CATEGORY_EVENING` (`evening`), `ACTION_DID_IT`, `ACTION_NOT_TODAY`, `NOT_TODAY_OPENS_APP` (false), `REMINDERS_NEED_OFFERS` (false), `PLAY_SOUND` (true), `SYNC_DEBOUNCE_MS` (300), storage keys |
| `utils/notifications/plan-device.ts`, `.check.mjs` | §5.1 |
| `utils/notifications/diff-plan.ts`, `.check.mjs` | §5.2 |
| `utils/notifications/device-list.ts`, `.check.mjs` | §5.3 |
| `utils/notifications/tap-rules.ts`, `.check.mjs` | §5.4 |
| `utils/notifications/privacy.ts`, `.check.mjs` | §5.5 |
| `utils/notifications/ask-rules.ts`, `.check.mjs` | §5.6 |
| `utils/notifications/device.ts` | Every `expo-notifications` call, each wrapped: the handler at module scope, `ensureChannel`, `registerCategories`, `readPermission`, `requestPermission`, `pendingIds`, `apply(diff)`, the serial `queue`, `clearDeviceNotifications` |
| `utils/notifications/device-store.ts` | The stored list (read, write, the in-memory snapshot and its `subscribe`), the Not today record |
| `utils/notifications/listener.ts` | The module-scope response listener, the queue, `takeTaps`, `subscribeTaps`, `readLastResponse` |
| `utils/notifications/ask-store.ts` | The one open ask: `openAsk`, `settleAsk`, `subscribe`, `snapshot` |
| `hooks/use-notification-permission.ts` | §4.7 (replaces F4's stub) |
| `hooks/use-notification-ask.ts` | §4.6, §4.8, and the internal hook the host uses to settle the ask and count a Not now (replaces F4's stub) |
| `components/notifications/notifications-host.tsx` | §4.9 (replaces F4's stub) |
| `components/notifications/use-notification-sync.ts` | §4.1 |
| `components/notifications/use-notification-taps.ts` | §4.5 |
| `components/notifications/ask-sheet.tsx` | The sheet, presentational: `{ open, time, avoid, offers, onTime, onOffers, onRemind, onNotNow }` |
| `components/notifications/offers-row.tsx` | The ticked or unticked offers row |
| `constants/copy-gaps/notifications.ts` | `channelName` (Android's settings list, draft "Reminders"); and, only if `Copy` has none when the slice is cut, the stepper's `earlier`, `later`, `field` labels |
| `components/dev/scenarios/notifications.tsx` | §8 |

**Foreign edits:** none planned. If F4's spec does not already do A1 and A2, the minimal forms are
listed in §11 and in the hand-back.

## 8. Gallery scenarios

From F4's fixtures through its scenario API, in group `notifications`. A lock screen is the system's,
so each `notification · …` scenario renders a dev-only preview card from the real pipeline
(`wantedPlan` then `toDeviceItems` on the fixture, at the fixture's clock): the time, the body, what a
tap opens (`notificationOpens`), and for the held-down still the two action words. Dev-only labels
are not copy.

| Still id | Fixture | Renders |
| --- | --- | --- |
| `sheet.notification-time` | `first` | `AskSheet` open, 9:00, box unticked |
| `notification · morning` | `waiting` | The first `morning` item |
| `notification · remind me` | `active`, row `remindAt` 18:30 | The `reminder` item |
| `notification · evening` | `active`, `onItAt` two hours before the evening time | The `evening` item |
| `notification · evening, held down` | Same | The same, with `eveningDidIt` and `eveningNotToday` |
| `notification · the last line` | `waiting` | The `stillHere` item |
| `notification · day 1`, `· day 3`, `· day 7`, `· day 30` | `stageOneDoneFree`, offers on, `launchEnds` 15 days after the anchor | Each item |
| `notification · price notice` | Same | The `launchEnding` item, `{date}` filled |
| `notifications · the plan` | Each of `waiting`, `active`, `stageOneDoneFree`, `subscriberMid`, `lapsed`, `finished` | The whole wanted list, one row each |

`sheet.notification-time` sits in the lab's `first` group, which Arch §5 gives S1's acceptance. The
sheet is this slice's, so S1 does not build that scenario.

## 9. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` at zero from `good-partner/`.

1. **The device adapter against the installed API.** `config.ts`, `device.ts` (handler, channel,
   categories, permission, pending ids, apply, queue, clear), with every call typed from
   `expo-notifications` 57 and wrapped. Proves the API shapes before anything depends on them.
   True after: the module compiles; nothing imports it yet.
2. **The diff.** `diff-plan.ts` and its eleven cases. Command: `npm run check`.
3. **The list.** `device-list.ts` and its check; `device-store.ts` over AsyncStorage.
4. **Plan to device.** `plan-device.ts` and its eleven cases, including the 35-day and 16-day walks.
   If F2's export names differ from the lab's, grep `utils/loop` and follow F2.
5. **Privacy.** `privacy.ts`, its unit cases and the fallback-lines case.
6. **Permission.** `use-notification-permission.ts` (replace the stub).
7. **The sync.** `use-notification-sync.ts`; the host mounts it; the gate, the debounce, the
   foreground. True after: a fixture change in the sandbox changes the wanted signature.
8. **Taps.** `tap-rules.ts` and its check; `listener.ts`; `use-notification-taps.ts`; the Not today
   record and its clearing.
9. **The ask.** `ask-rules.ts` and its check; `ask-store.ts`; `ask-sheet.tsx`, `offers-row.tsx`;
   `use-notification-ask.ts` (`useNotificationAsk`, `useCanRemindLater`); the host renders the sheet.
   Copy gaps written.
10. **Sign-out.** `clearDeviceNotifications` exported; the host's user-id mismatch clears; A2 wired
    as F4's spec allows (or listed as a foreign edit).
11. **Scenarios.** `scenarios/notifications.tsx`, every row of §8.
12. **Hand-back.** Fill "As built"; list copy gaps, amendments taken or not, foreign edits.

## 10. Acceptance

- Arch constraint 2: typecheck, lint and `npm run check` at zero; no path outside §7 changed except
  listed foreign edits.
- `node --test src/utils/notifications/diff-plan.check.mjs` passes, including "a passed purchase
  reminder is never set again" (case 6) and "what to cancel, what to schedule" (cases 1 to 4).
- `node --test src/utils/notifications/device-list.check.mjs` passes (the store's check).
- `node --test src/utils/notifications/privacy.check.mjs` passes over the nine lines and two action
  words against every program name, stage theme and action title.
- `node --test src/utils/notifications/plan-device.check.mjs` passes the 35-day walk (each purchase
  reminder once) and the 16-day walk (nine mornings, the last line, then nothing).
- `rtk proxy grep -rn "cancelAllScheduledNotificationsAsync" src` finds it only inside
  `clearDeviceNotifications`.
- `rtk proxy grep -rn "from '@/" src/utils/notifications/*.ts` shows `import type` only in the six
  pure modules.
- `rtk proxy grep -rn "expo-task-manager" src` finds nothing; `package.json` and `app.json` unchanged.
- The gallery lists every row of §8 by its still id.

## 11. Contract amendments requested

**A1. Launch pricing for the planner.** The price notice needs `launch` (the launch offering is the
current one) and `launchEnds` (its metadata date). F4 already reads `launch` to pick the paywall
variant (`openPaywall` calls `paywallVariant({ launch, … })`), but no hook exposes it, and S6's
`use-store.ts` is not a contract file. Requested in Arch §6.6, F4, real:

```ts
// hooks/use-launch-pricing.ts
export function useLaunchPricing(): { loading: boolean; launch: boolean; launchEnds: DayKey | null }
```

With no RevenueCat key: `{ loading: false, launch: false, launchEnds: null }`. Used in §4.1 step 3.
If refused: S5 passes `launch: false, launchEnds: null`, and the price notice never goes out.

**A2. Nothing scheduled after sign-out.** The host lives in the home scene, which is gone once the
user signs out, so it cannot clear the device then; a signed-out phone would keep the last user's
mornings for two weeks. Requested in Arch §6.6: S5's `clearDeviceNotifications(): Promise<void>`
(from `utils/notifications/device.ts`) joins the allowed cross-slice imports, and F4's `useSignOut`
and `useDeleteAccount` await it before the session ends. The host's user-id check (§4.2) stays as
the second line of defence.

## 12. Left for the device pass

Real delivery at the planned minutes, on both platforms; the evening notification held down with its
two buttons; Did it from a killed app reaching the Feedback; Not today with the app backgrounded and
with it killed (and whether `getLastNotificationResponse` returns a background action at the next
launch); a cold-start tap on each type; the system prompt after "Remind me at", and on Android 13 the
prompt appearing only after the channel; categories surviving a relaunch; the sound; the banner while
the app is open; a time-zone change re-setting every time; the old build's reminders cleared on the
first run.

## 13. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | Not today from a killed app may never reach JS (Arch §12 row 7) | `opensAppToForeground: false`. If lost, the card stays Active until the next morning closes it, which is the same day's outcome without `closed_by`. `NOT_TODAY_OPENS_APP = true` makes it open the app |
| 2 | Guideline 4.5.4 and the four reminders (traceability row 32) | As FB 26; `REMINDERS_NEED_OFFERS = true` is the safe form |
| 3 | Sound | On (`PLAY_SOUND`); silent in the foreground |
| 4 | Closing the ask sheet without a button | Counts as Not now |
| 5 | The offers box when the profile already says yes | Starts at `settings.offers` |
| 6 | A Did it tapped after the morning boundary | Opens Today with no intent |
| 7 | The Android channel | Id `daily-reminder` kept, renamed from the copy gap; one channel for all nine |
| 8 | A reinstall loses the list | A purchase reminder already sent may go out once more. Accepted |
| 9 | `getAllScheduledNotificationsAsync` fails | The stored list stands in for what is pending |
| 10 | A stage theme that is an everyday word could trip the privacy check | Whole-word match; a real clash is fixed in the copy, not the rule |
| 11 | `{date}` format | Device locale, day and long month |
| 12 | Launch pricing source (A1 refused) | No price notice |
| 13 | Analytics | No events added; the list is F4's |

## As built

5 December 2026, on `feat/v1-notifications`. Tasks 1 to 12 are built; typecheck and lint at zero,
`npm run check` 604 pass (557 before the slice; 47 added); 609 after fix round 1.

### What was built

Every file of §7 with the exports of §5 and §6, replacing F4's four stubs (`NotificationsHost`,
`useNotificationAsk`, `useCanRemindLater`, `useNotificationPermission`, and the no-op
`clearDeviceNotifications`). The exported shapes of the hooks are the stubs' exactly; the Me tab's calls
compile unchanged.

- **Pure, each with its check:** `diff-plan` (the eleven cases plus a repeated id), `device-list` (parse,
  prune, the counts, `canRemindLater` over them), `plan-device` (the eleven cases including the 35-day and
  16-day walks, plus the signature), `tap-rules` (every branch, including Did it the next morning and Not
  today on a done or closed card), `privacy` (unit cases, then the nine lines and two action words of
  `COPY_FALLBACK` against all 107 action titles, 8 program names and their stage themes: no clash),
  `ask-rules`.
- **Device:** `device.ts` holds every `expo-notifications` call, each wrapped (sync throws and rejections);
  `device-store.ts` the AsyncStorage list with its in-memory snapshot and the Not today record;
  `listener.ts` the module-scope response listener and queue; `ask-store.ts` the one ask in flight.
- **Hooks and host:** `useNotificationSync` (gate, wanted list, signature, debounced pass on the device
  queue, foreground), `useNotificationTaps` (cold start, drain, the Not today record), the ask sheet and
  offers row, `useNotificationAsk`, `useCanRemindLater`, `useNotificationPermission`, and the host that
  runs them and draws only the ask sheet.
- **Gallery:** group `notifications`, every row of §8 (below for the plan row).

### Where it differs from the spec, and why

| Point | As built | Why |
| --- | --- | --- |
| A1 launch pricing | `useStoreOffer()` (`launch`, `launchEnds`; loading is `status === 'loading'`), as Rulings §10 | The ruling; `use-launch-pricing.ts` is not built |
| Foreground handler | `shouldPlaySound: Platform.OS === 'android' ? PLAY_SOUND : false` | Review 12 #1: on Android a silent foreground notification shows no banner |
| An item set again (a CMS edit) | The diff schedules it without cancelling (case 7); `apply` cancels each scheduled id first, then schedules | The review: nothing relies on the system replacing a pending identifier |
| The `notifications · the plan` still | Six scenarios, `notifications · the plan · <fixture>`, one per fixture | A scenario holds one fixture |
| `AskSheet` props | `onRemind(t)` takes the time the button names | A time still being typed names the button (Me's `chosenClock` rule) and must be what is stored; the sheet keeps the draft, the host the held time |
| The foreground | The sync and the taps each subscribe to `AppState` (the sync also invalidates the permission) | An effect event cannot be handed from one hook to another; one subscription each keeps every drain in a passive effect |
| `nowEpoch` and the pass's inputs | Inside its queued job the pass reads the loop (`readLoop`), the entitlements, the store offer (`readStoreOffer`) and the permission from the cache, passes the same gate, and plans, diffs and prunes on one clock, `nowDate()` (the app's, with the dev offset), not `Date.now()`; `fromWall(loop.now)` during render (signature, `useCanRemindLater`) | Rulings §0.4 (fix round 1 #4): a late render must not prune by yesterday's key; in dev the offset no longer splits planned time from passed time. A dev offset still makes the system fire at the offset's real instant |
| Taps routed by | `readLoop(qc, userId)` at the moment of the drain, not the render's loop | Rulings §0.4; a return to the foreground the next morning must not route by yesterday's key |
| Not today, "once per record per session" | Within one drain the queued tap and the stored record send it once; each later drain (each foreground) sends it again while the record stands. The record is judged on its own (`recordFate`): removed once its day has passed, the card is closed or it is another user's; an ignored tap no longer removes it | §4.5's two sentences read together; fix round 1 #3 |
| `clearDeviceNotifications` | Cancels what is scheduled **and dismisses what was delivered** (`dismissAllNotificationsAsync`); also halts every later pass until a host mounts again; the host's other-user clear is `prepareDevice(userId)`, queued before the first pass | A debounced pass could otherwise land between the clear and the reload of sign-out. `cancelAllScheduledNotificationsAsync` is in one helper, `clearAll`, reached by those two only (the acceptance grep reads it so) |
| Whose notification it is (fix round 1 #1) | Each payload carries `data.uid`; `readResponse` reads it and `routeTap` ignores a tap or action set for anyone but the signed-in user, and an action carrying no user; only a plain tap on the old app's notification (no user) still opens Today. The stored Not today record carries the user too. A handled response is also cleared as the last response | A notification left in the shade by A must never close or open B's day |
| A tap that waited (fix round 1 #2) | Each queued tap keeps its arrival; the drain drops an open or a Did it older than `TAP_MAX_AGE_MS` (10 s, the nav's `HOLD_MS`); a Not today is kept (its record carries it) | The app never jumps somewhere long after the tap |
| A failed schedule (fix round 1 #6) | `apply` returns the ids whose scheduling failed; `keptAfterApply` leaves them out of the stored list | Else, with the pending read failing later, it would count as gone out |
| The ask's typed time (fix round 1 #5) | `AskSheet` resets its draft each time it opens | It stays mounted between asks |
| `useNotificationPermission` inside a fixture | `request()` and `openSettings()` do nothing; `ask()` resolves `notNow` | The gallery must never raise the system prompt |
| The ask's offers box | `settings.offers` is read from `loop.profile.offersOptIn` in the sync (the same value `useSettings` returns) | Saves a second loop derivation in the host; the ask itself uses `useSettings` |
| `ask()` deciding | After awaiting the permission read, from the cache (`ensureQueryData`, the profile query) | A first I'm on it before the permission read lands must not skip the ask |

### Foreign edits

None. A2 was already wired by F4: `localTeardown` awaits `clearDeviceNotifications()` for both sign-out
and delete account.

### Copy gaps (`constants/copy-gaps/notifications.ts`)

| Key | Words | Proposed CMS path |
| --- | --- | --- |
| `channelName` | "Reminders" | `today.notifications.channelName` |
| `clockEarlier` | "Earlier" | `config.chrome.clockEarlier` (same key and words as S4's, Rulings §0.1) |
| `clockLater` | "Later" | `config.chrome.clockLater` |
| `clockField` | "Time, on the 24-hour clock" | `config.chrome.clockField` |

### Pending for the database

Nothing. `notification_asks` and `offers_opt_in` are written through F1's `updateProfile`.

### Left for the device pass

All of §12: real delivery at the planned minutes on both platforms; the evening notification held down
with its two buttons; Did it from a killed app reaching the Feedback; Not today with the app
backgrounded and killed (and whether `getLastNotificationResponse` returns a background action at the
next launch); a cold-start tap on each type (the nav holds it for 10 s); the system prompt after "Remind
me at", and on Android 13 the prompt only after the channel; categories surviving a relaunch; the
sound; **the banner while the app is open, on Android too** (review 12 #1); a time-zone change setting
every time again; the old build's reminders cleared on the first run (they are unknown pending ids). The
gallery stills were type-checked, not looked at: no Metro or simulator in this slice.

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **Copy:** `constants/copy-gaps/notifications.ts` is empty since wave 4's content pass; its lines are CMS
  fields (spec 04).
- **The plan previews** in the gallery clear the status bar (`components/dev/scenarios/notifications.tsx`),
  a capture fix; the app's own screens are unchanged.

### Last fix round (the final review; 2026-12-06)

| Finding | As built now |
| --- | --- |
| M3, a session lost without sign-out | `NotificationSessionWatch` (mounted under `AuthProvider` in `app/_layout.tsx`, since the home scene and `NotificationsHost` are gone by then) runs `useClearOnSessionLoss`: when the session goes from a user to none and the device is not already halted by a sign-out or delete (`sessionLossClears`, `device-list.ts`, checked), `clearDeviceNotifications()` leaves nothing scheduled, delivered or stored. The next host to mount for a user un-halts the device as before. Not done: the first half of M3 (a time-zone change with the app closed still fires at the old zone's instants until the next open) |
