# Daily Action Reminders

Date: 2026-07-29

## Problem

Phase 3 lists "Push notifications" as outstanding: users who forget to open the
app silently drop their streak and their program stalls. `user_programs.current_day`
only advances when a completion row is inserted, so a lapsed user is not
"behind" in any way the system notices — the program just sits there.

Users need an opt-in daily nudge when today's action is still outstanding.

**Context commit:** `56159ca` (`feat: allow account step in different order`).

## Goal

An opt-in daily reminder, off by default, that:

- fires at a user-chosen time,
- does **not** fire on a day the action is already done,
- does not fire at all when there is no active program or the program is
  finished,
- is authored in Sanity like every other user-visible string in the app.

## Non-goals

- **Server-driven push.** No `device_tokens` table, no Edge Function, no
  `pg_cron`, no APNs/FCM credentials. Everything needed to decide whether to
  notify already exists on-device (`progress.lastCompletedAt`); a server would
  only re-derive it. Revisit when reminders must change remotely or when
  re-engaging users who have not opened the app in weeks.
- Naming the day's action in the notification body. `current_day` advances on
  completion, not by calendar date, so which action falls on which *date* is
  unknowable at schedule time.
- An onboarding opt-in step, snooze, per-minute time selection, streak-risk or
  week-complete notifications.
- Storing the preference in Supabase. It is a local preference for a local
  notification.

## Design

### 1. Scheduling model — a rolling window of one-shot triggers

A `DAILY` repeating trigger is the obvious choice and is wrong here: it fires at
19:00 even when the user completed at 18:00, and there is no API to skip a
single occurrence. Cancelling and re-arming it after a completion re-arms it for
*today* 19:00, which is still in the future.

Instead, `syncReminders()` cancels everything and schedules **one-shot `DATE`
triggers for the next 14 days** at the chosen time:

```
cancelAllScheduledNotificationsAsync()
  → nextReminderDates(now, time, lastCompletedAt) → Date[]
  → scheduleNotificationAsync({ trigger: { type: DATE, date } }) per date
```

14 days sits well under iOS's 64-pending-notification cap and covers any
realistic gap between app opens. If a user does not open the app for more than
two weeks the reminders stop — an acceptable, arguably desirable, ceiling.

`nextReminderDates` is pure and is the only branchy logic in the feature:

```ts
nextReminderDates(
  now: Date,
  time: string,               // "19:00"
  doneToday: boolean,
  horizonDays = 14,
): Date[]
```

Rules:

- Today is included only if the time has not yet passed **and** `doneToday` is
  false.
- Days 1..horizon-1 are always included.
- An unparseable `time` returns `[]` rather than throwing.

It takes `doneToday` as a boolean rather than the raw `lastCompletedAt` so the
module imports nothing at all — that is what lets its `.check.mjs` run under
bare node, which cannot resolve the `@/` path alias. The caller applies
`isTodaysActionDone`.

The caller skips scheduling entirely (and cancels) when notifications are
disabled, there is no active program, or `completedActions >= totalActions`.

### 2. `isTodaysActionDone` moves out of the screen

The function lives inline in `src/app/today.tsx` today. The scheduler needs the
identical definition of "done today" — two copies would drift the moment the
4-hour grace window is tuned. It moves to `src/utils/program/done-today.ts` and
both call sites import it. No behaviour change.

### 3. Sync points

One `useReminder()` hook owns the preference and re-arms the window from an
effect keyed on `[settings, progress, notificationTitle, notificationBody]`. It
is mounted in two places:

| Mount | Covers |
|---|---|
| `AppShell` (`_layout.tsx`) | Every app open, plus any change to the progress query — including the completion mutation, which writes `userProgressQueryKey` via `setQueryData`. |
| The reminder card on Profile | The switch and preset pills. |

`today.tsx` therefore needs **no** reminder code: completing an action already
updates `lastCompletedAt` in the query cache, which re-runs the effect and drops
today's reminder. The screen stays unaware the feature exists.

Two live instances of the hook means two concurrent `syncReminders()` calls are
possible, and interleaved cancel/schedule pairs would leave duplicates. The
scheduler chains calls on a module-level promise so the last caller wins — since
every run begins by cancelling everything, serialising is sufficient and
deduplication is not needed.

**Serialising alone is not enough, though: the two instances must also share the
settings.** This spec originally gave each instance its own `useState`, which is
a bug — found in review of Task 4, 2026-07-29. `applySync` cancels every pending
notification *before* it checks `settings.enabled`, so an instance holding a
stale `enabled: false` wipes a reminder the other instance just scheduled. The
sequence is ordinary: `AppShell` mounts and reads `enabled: false`, the user
toggles the switch on from Profile, the user completes an action, the resulting
`setQueryData` re-fires `AppShell`'s effect with its stale copy, and every
pending reminder is silently cancelled.

The settings therefore live in the react-query cache under `["reminder"]` rather
than in component state — one value, observed by every mount, updated in the
same tick by whichever instance writes it. That is also what the rest of the app
already does with shared state. The effect must not sync until that query has
resolved, or the first render of every app open cancels the pending set while
holding a default nobody chose.

No `AppState` listener. React Query does not refetch on foreground in this app,
and the 14-day horizon makes a mid-session re-arm unnecessary.

### 4. Storage

One `AsyncStorage` key, `reminder`, holding `{ enabled: boolean, time: string }`.
`AsyncStorage` is already a dependency (Supabase session persistence). It is the
durable copy; the react-query entry above is the in-memory one every mount reads,
and a write updates both.

### 5. Permissions

Requested on first toggle-on, never at launch. `getPermissionsAsync` →
`requestPermissionsAsync` if undetermined. A denial flips the switch back off and
swaps the card body for `reminderDeniedState`, whose CTA calls
`Linking.openSettings()`. Android 13+ `POST_NOTIFICATIONS` is handled by the same
call; `expo-notifications` adds the manifest permission itself.

`setNotificationHandler` is registered at module scope so a reminder arriving
while the app is foregrounded still shows a banner.

### 6. Sanity

A new `reminders` field group on `profilePage`, following the existing
`page.data?.x ?? Copy.profile.x` pattern — every field optional, every field with
a code fallback.

| Field | Type | Purpose |
|---|---|---|
| `reminderTitle` | string | Card heading |
| `reminderSubtitle` | string | Card subheading |
| `reminderPresets[]` | `{ time, label }[]` | The preset times themselves are content, not code |
| `reminderNotificationTitle` | string | Notification title |
| `reminderNotificationBody` | string | Notification body |
| `reminderDeniedState` | `screenState` | Shown when the OS has denied permission |

`reminderPresets[].time` is validated in the Studio against `/^\d{2}:\d{2}$/`.
Presets fall back to Morning 09:00 / Evening 19:00 / Night 21:00.

Because copy is read at schedule time and the window is re-armed on every app
open, a Sanity edit lands on the user's next launch.

### 7. UI

One `Surface` on the Profile screen, between the strength/focus card and the
Manage Subscription link: heading, subheading, a `Switch`, and — when enabled —
a row of preset `Pill`s with the selected one highlighted. Reuses `Surface`,
`Pill`, `ThemedText` and the existing semantic theme tokens. No new UI
primitive; `Switch` comes from `react-native`.

## Files

```
new   good-partner/src/utils/notifications/reminder-dates.ts        # pure, imports nothing
new   good-partner/src/utils/notifications/reminder-dates.check.mjs
new   good-partner/src/utils/notifications/schedule.ts              # all expo-notifications calls
new   good-partner/src/utils/program/done-today.ts                  # moved out of today.tsx
new   good-partner/src/hooks/use-reminder.ts
new   good-partner/src/components/reminder-card.tsx
edit  good-partner/src/app/profile.tsx          # render the card
edit  good-partner/src/app/today.tsx            # import the moved done-today
edit  good-partner/src/app/_layout.tsx          # mount useReminder()
edit  good-partner/src/constants/copy.ts        # fallbacks
edit  good-partner/src/utils/sanity/queries/pages.ts
edit  good-partner/src/utils/sanity/types/pages.ts
edit  good-partner/app.json                     # expo-notifications plugin
edit  studio-gp/schemaTypes/pages/profile/profilePage.ts
```

One new dependency (`expo-notifications`), no database migration.

## Error handling

Every `expo-notifications` call is wrapped so a failure degrades to "no
reminders" rather than a crash — the same posture as the RevenueCat integration.
Specifically: `syncReminders` swallows scheduling errors, and a failed permission
request is treated as a denial. The AsyncStorage read falls back to
`{ enabled: false }`.

## Verification

1. `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/notifications/reminder-dates.check.mjs`
   — asserts the date-window rules: today skipped when done, today skipped when
   the time has passed, today included otherwise, correct count, month-boundary
   rollover, empty on bad input, plus the `isTodaysActionDone` grace window.
2. `npm run typecheck` and `npm run lint` — both must stay at zero.
3. Device pass on a dev build (`npx expo run:ios`; pods are installed but have
   never been launched). Local notifications are unreliable in Expo Go on SDK 56,
   so this cannot be verified in Expo Go: toggle on → accept permission →
   confirm a pending notification exists → complete the action → confirm today's
   is gone.
