# Daily Action Reminders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An opt-in daily local notification that reminds the user to complete their outstanding action, and stays silent on days they have already done it.

**Architecture:** No server. `expo-notifications` schedules a rolling window of 14 one-shot `DATE` triggers on-device; every re-arm cancels the whole pending set first, so the pending notifications always match current settings and progress. The pure date maths lives in an import-free module with a bare-node check; all `expo-notifications` calls live behind one effectful module that swallows failures.

**Tech Stack:** Expo SDK 56 / React Native 0.85 / React 19, `expo-notifications`, `@react-native-async-storage/async-storage` (already installed), `@tanstack/react-query` v5, NativeWind, Sanity Studio v5.

**Spec:** `docs/superpowers/specs/2026-07-29-daily-reminders-design.md`

## Global Constraints

- **Working directories:** app commands run from `good-partner/`, Studio commands from `studio-gp/`. There is no workspace tooling.
- **Zero errors, zero warnings.** `npm run typecheck` and `npm run lint` must exit 0 after every task. They are at zero today; keep them there.
- **No test framework, and adding one is a deliberate non-goal.** Logic checks are standalone `*.check.mjs` files run by bare node, using `node:assert/strict`, ending in a `console.log('<name>: N checks passed')` line. Follow `good-partner/src/utils/program/streak.check.mjs` exactly.
- **Path aliases:** `@/*` → `good-partner/src/*`. Use them in `.ts`/`.tsx`. `.check.mjs` files use relative paths with explicit `.ts` extensions, because bare node cannot resolve the alias.
- **File naming:** kebab-case.
- **Styling:** NativeWind `className` with semantic theme tokens and dark variants (`bg-surface dark:bg-surface-dark`, `text-content-muted dark:text-content-muted-dark`). Never raw hex in `className`.
- **All user-visible copy is Sanity-authored with a code fallback.** The pattern is `page.data?.field ?? Copy.<screen>.<field>`. Every new Sanity field is optional.
- **React rules are lint-enforced (React Compiler is on).** Call every hook before any early return. Never resolve a component into a render-scoped variable.
- **No new database migration, no `device_tokens` table, no Edge Function.** This feature is local-only by design.

---

### Task 1: Pure date-window logic

The only branchy logic in the feature, and the only part with a check. This module must import nothing, so `reminder-dates.check.mjs` runs under bare node.

**Files:**
- Create: `good-partner/src/utils/notifications/reminder-dates.ts`
- Create: `good-partner/src/utils/program/done-today.ts`
- Create: `good-partner/src/utils/notifications/reminder-dates.check.mjs`
- Modify: `good-partner/src/app/today.tsx` (delete the inline `isTodaysActionDone`, import the moved one)

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `isTodaysActionDone(lastCompletedAt: string | null, now?: Date): boolean` from `@/utils/program/done-today`
  - `nextReminderDates(now: Date, time: string, doneToday: boolean, horizonDays?: number): Date[]` from `@/utils/notifications/reminder-dates`
  - `REMINDER_HORIZON_DAYS: number` (14) from the same module

- [ ] **Step 1: Write the failing check**

Create `good-partner/src/utils/notifications/reminder-dates.check.mjs`:

```javascript
import assert from 'node:assert/strict'
import { nextReminderDates, REMINDER_HORIZON_DAYS } from './reminder-dates.ts'
import { isTodaysActionDone } from '../program/done-today.ts'

// ── nextReminderDates ─────────────────────────────────────────────
// 27 Jul 2026, 09:30 local. The reminder time is 19:00, so today is still open.
const morning = new Date(2026, 6, 27, 9, 30)

const open = nextReminderDates(morning, '19:00', false)
assert.equal(open.length, REMINDER_HORIZON_DAYS, 'today is open — full horizon')
assert.equal(open[0].getDate(), 27, 'first date is today')
assert.equal(open[0].getHours(), 19, 'fires at the chosen hour')
assert.equal(open[0].getMinutes(), 0, 'fires at the chosen minute')
assert.equal(open[1].getDate(), 28, 'second date is tomorrow')
// 27 Jul + 13 days = 9 Aug.
const last = open[REMINDER_HORIZON_DAYS - 1]
assert.equal(last.getMonth(), 7, 'last date rolls into August')
assert.equal(last.getDate(), 9, 'last date is horizon-1 days out')

const done = nextReminderDates(morning, '19:00', true)
assert.equal(done.length, REMINDER_HORIZON_DAYS - 1, "today's action is done — today skipped")
assert.equal(done[0].getDate(), 28, 'first date is tomorrow when today is done')

// 27 Jul 2026, 21:00 — 19:00 has already gone by, so today can never fire.
const evening = new Date(2026, 6, 27, 21, 0)
const passed = nextReminderDates(evening, '19:00', false)
assert.equal(passed.length, REMINDER_HORIZON_DAYS - 1, 'time already passed — today skipped')
assert.equal(passed[0].getDate(), 28, 'first date is tomorrow when the time has passed')

// A date exactly equal to now is in the past by the time it is scheduled.
assert.equal(
  nextReminderDates(new Date(2026, 6, 27, 19, 0), '19:00', false)[0].getDate(),
  28,
  'exactly now does not count as future',
)

// Crosses a month boundary: 25 Jul + 14 days lands in August.
const monthEdge = nextReminderDates(new Date(2026, 6, 25, 9, 0), '09:00', true)
assert.equal(monthEdge[monthEdge.length - 1].getMonth(), 7, 'window spans into August')

// Malformed times produce nothing rather than throwing.
for (const bad of ['', 'nope', '19', '19:0:0', '25:00', '19:60', '-1:00']) {
  assert.deepEqual(nextReminderDates(morning, bad, false), [], `rejects "${bad}"`)
}
assert.equal(nextReminderDates(morning, '09:05', false)[0].getMinutes(), 5, 'parses minutes')

// A zero horizon schedules nothing — used when the program is finished.
assert.deepEqual(nextReminderDates(morning, '19:00', false, 0), [], 'zero horizon')

// ── isTodaysActionDone ────────────────────────────────────────────
const now = new Date(2026, 6, 27, 9, 30)
const at = (daysAgo, hour = 12) => new Date(2026, 6, 27 - daysAgo, hour).toISOString()

assert.equal(isTodaysActionDone(null, now), false, 'never completed')
assert.equal(isTodaysActionDone('not-a-date', now), false, 'unparseable timestamp')
assert.equal(isTodaysActionDone(at(0, 8), now), true, 'completed earlier today')
assert.equal(isTodaysActionDone(at(1, 12), now), false, 'completed yesterday midday')
assert.equal(isTodaysActionDone(at(2), now), false, 'two days ago')

// The grace window: completed 23:50, checked at 00:30 the next calendar day.
// The user calls that "tonight", so it must still count as done.
assert.equal(
  isTodaysActionDone(
    new Date(2026, 6, 26, 23, 50).toISOString(),
    new Date(2026, 6, 27, 0, 30),
  ),
  true,
  'late-night completion is still done just after midnight',
)
assert.equal(
  isTodaysActionDone(
    new Date(2026, 6, 26, 19, 0).toISOString(),
    new Date(2026, 6, 27, 0, 30),
  ),
  false,
  'an early-evening completion has expired by 00:30',
)

console.log('reminder-dates: 29 checks passed')
```

- [ ] **Step 2: Run the check to verify it fails**

Run from `good-partner/`:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/notifications/reminder-dates.check.mjs
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` — neither module exists yet.

- [ ] **Step 3: Create `done-today.ts`**

This is a move, not a rewrite. The body is lifted verbatim from `good-partner/src/app/today.tsx:32-39`; the only change is the injectable `now`, which defaults to the previous behaviour.

Create `good-partner/src/utils/program/done-today.ts`:

```typescript
/**
 * Whether the current day's action is already done.
 *
 * The 4-hour grace window is deliberate: a completion at 23:50 is still "today"
 * to the user at 00:30, even though the calendar date has rolled over. Shared by
 * the Today screen and the reminder scheduler — two definitions of "done today"
 * would drift the first time this window is tuned.
 */
export function isTodaysActionDone(
  lastCompletedAt: string | null,
  now: Date = new Date(),
): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt).getTime();
  const hoursSinceCompletion = (now.getTime() - completed) / 1000 / 60 / 60;
  if (hoursSinceCompletion < 4) return true;
  return new Date(lastCompletedAt).toDateString() === now.toDateString();
}
```

- [ ] **Step 4: Create `reminder-dates.ts`**

Create `good-partner/src/utils/notifications/reminder-dates.ts`:

```typescript
/**
 * How many days ahead reminders are scheduled. iOS caps pending notifications
 * at 64, so 14 leaves plenty of headroom. If the app is not opened for longer
 * than this the reminders lapse — an acceptable ceiling for a local-only
 * feature, since re-engaging a two-week-lapsed user needs a server anyway.
 */
export const REMINDER_HORIZON_DAYS = 14;

/** "19:00" → `{ hours: 19, minutes: 0 }`; `null` when malformed. */
function parseTime(time: string): { hours: number; minutes: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

/**
 * The local dates a reminder should fire on, one per day.
 *
 * Today is included only when the time has not yet passed and the action is not
 * already done. Every later day is unconditional: whether it will be needed
 * cannot be known now, and the window is re-armed on every app open anyway.
 */
export function nextReminderDates(
  now: Date,
  time: string,
  doneToday: boolean,
  horizonDays: number = REMINDER_HORIZON_DAYS,
): Date[] {
  const parsed = parseTime(time);
  if (!parsed) return [];

  const dates: Date[] = [];
  for (let offset = 0; offset < horizonDays; offset++) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      parsed.hours,
      parsed.minutes,
      0,
      0,
    );
    if (offset === 0 && (date.getTime() <= now.getTime() || doneToday)) continue;
    dates.push(date);
  }
  return dates;
}
```

- [ ] **Step 5: Run the check to verify it passes**

Run from `good-partner/`:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/notifications/reminder-dates.check.mjs
```

Expected: `reminder-dates: 29 checks passed`

- [ ] **Step 6: Point `today.tsx` at the moved function**

In `good-partner/src/app/today.tsx`, delete this block (currently at lines 32-39):

```typescript
function isTodaysActionDone(lastCompletedAt: string | null): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt).getTime();
  const now = Date.now();
  const hoursSinceCompletion = (now - completed) / 1000 / 60 / 60;
  if (hoursSinceCompletion < 4) return true;
  return new Date(lastCompletedAt).toDateString() === new Date().toDateString();
}
```

and add the import alongside the other `@/utils/program/*` imports:

```typescript
import { isTodaysActionDone } from "@/utils/program/done-today";
```

The single call site (`const doneToday = progress ? isTodaysActionDone(progress.lastCompletedAt) : false;`) is unchanged — the new `now` parameter defaults to `new Date()`.

- [ ] **Step 7: Verify typecheck and lint**

Run from `good-partner/`:

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0, no output beyond the lint summary.

- [ ] **Step 8: Commit**

```bash
git add good-partner/src/utils/notifications/reminder-dates.ts \
        good-partner/src/utils/notifications/reminder-dates.check.mjs \
        good-partner/src/utils/program/done-today.ts \
        good-partner/src/app/today.tsx
git commit -m "feat(reminders): pure reminder-date window + shared done-today"
```

---

### Task 2: Sanity copy — schema, query, types, fallbacks

Copy lands before the code that consumes it, so the hook and card in later tasks compile against real types.

**Files:**
- Modify: `studio-gp/schemaTypes/pages/profile/profilePage.ts`
- Modify: `good-partner/src/utils/sanity/queries/pages.ts:1-19` (`profilePageQuery`)
- Modify: `good-partner/src/utils/sanity/types/pages.ts` (`ProfilePage`)
- Modify: `good-partner/src/constants/copy.ts:70-91` (`profile` block)

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces:
  - `ReminderPreset = { time: string; label: string }` exported from `@/utils/sanity/types/pages`
  - `ProfilePage.reminderTitle?`, `.reminderSubtitle?`, `.reminderPresets?: ReminderPreset[]`, `.reminderNotificationTitle?`, `.reminderNotificationBody?`, `.reminderDeniedState?: ScreenState`
  - `Copy.profile.reminderTitle`, `.reminderSubtitle`, `.reminderPresets`, `.reminderNotificationTitle`, `.reminderNotificationBody`, `.reminderDeniedState`

- [ ] **Step 1: Add the Studio fields**

In `studio-gp/schemaTypes/pages/profile/profilePage.ts`, add a group to the `groups` array, after `{name: 'account', title: 'Account'}`:

```typescript
    {name: 'reminders', title: 'Daily Reminder'},
```

Then append these fields to the `fields` array, after the `manageSubscriptionLabel` field and before the closing `]`:

```typescript
    // ── Daily reminder ──────────────────────────────────────────────
    defineField({
      name: 'reminderTitle',
      title: 'Reminder Card Title',
      type: 'string',
      initialValue: 'Daily reminder',
      group: 'reminders',
    }),
    defineField({
      name: 'reminderSubtitle',
      title: 'Reminder Card Subtitle',
      description: 'Explains what the reminder does. Shown under the title.',
      type: 'text',
      rows: 2,
      initialValue: "A nudge when the day's action is still waiting.",
      group: 'reminders',
    }),
    defineField({
      name: 'reminderPresets',
      title: 'Reminder Times',
      description:
        'The times a user can pick from. 24-hour "HH:MM" in the user\'s own timezone. Three works well; more than four will wrap badly on a small screen.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'time',
              title: 'Time',
              type: 'string',
              description: '24-hour, e.g. "09:00" or "19:00".',
              validation: (rule) =>
                rule
                  .required()
                  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, {name: 'HH:MM'}),
            }),
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: {title: 'label', subtitle: 'time'},
          },
        }),
      ],
      group: 'reminders',
    }),
    defineField({
      name: 'reminderNotificationTitle',
      title: 'Notification Title',
      description: 'The bold line in the notification itself.',
      type: 'string',
      initialValue: "Today's action is waiting",
      group: 'reminders',
    }),
    defineField({
      name: 'reminderNotificationBody',
      title: 'Notification Body',
      description:
        "Cannot name the day's action — reminders are scheduled up to two weeks ahead, and which action falls on which date depends on when the user completes them.",
      type: 'text',
      rows: 2,
      initialValue: 'A few minutes is all it takes. Keep your streak going.',
      group: 'reminders',
    }),
    defineField({
      name: 'reminderDeniedState',
      title: 'Notifications Blocked',
      description: 'Shown when the OS has denied notification permission. The CTA opens system settings.',
      type: 'screenState',
      group: 'reminders',
    }),
```

`defineArrayMember` is a new import in this file. Change the first line from:

```typescript
import {defineField, defineType} from 'sanity'
```

to:

```typescript
import {defineArrayMember, defineField, defineType} from 'sanity'
```

- [ ] **Step 2: Deploy the schema**

Run from `studio-gp/`:

```bash
npx sanity schema deploy
```

Expected: deploy succeeds. If it prompts for a workspace, pick the default one.

- [ ] **Step 3: Extend the GROQ query**

In `good-partner/src/utils/sanity/queries/pages.ts`, add these lines to `profilePageQuery`, after `errorState { heading, body, cta },`:

```groq
    reminderTitle,
    reminderSubtitle,
    reminderPresets[] { time, label },
    reminderNotificationTitle,
    reminderNotificationBody,
    reminderDeniedState { heading, body, cta },
```

- [ ] **Step 4: Extend the `ProfilePage` type**

In `good-partner/src/utils/sanity/types/pages.ts`, add this type above `ProfilePage`:

```typescript
/** A selectable reminder time. `time` is 24-hour "HH:MM" in the user's timezone. */
export type ReminderPreset = {
  time: string;
  label: string;
};
```

and add these fields inside `ProfilePage`, after `errorState?: ScreenState;`:

```typescript
  reminderTitle?: string;
  reminderSubtitle?: string;
  reminderPresets?: ReminderPreset[];
  reminderNotificationTitle?: string;
  reminderNotificationBody?: string;
  reminderDeniedState?: ScreenState;
```

- [ ] **Step 5: Add the code fallbacks**

In `good-partner/src/constants/copy.ts`, add these entries to the `profile` object, after the `errorState` block:

```typescript
    reminderTitle: "Daily reminder",
    reminderSubtitle: "A nudge when the day's action is still waiting.",
    reminderPresets: [
      { time: "09:00", label: "Morning" },
      { time: "19:00", label: "Evening" },
      { time: "21:00", label: "Night" },
    ],
    reminderNotificationTitle: "Today's action is waiting",
    reminderNotificationBody:
      "A few minutes is all it takes. Keep your streak going.",
    reminderDeniedState: {
      heading: "Notifications are turned off for this app.",
      cta: "Open settings",
    },
```

Note: `Copy` is declared `as const`, so `Copy.profile.reminderPresets` is a readonly tuple of readonly objects. Task 4 consumes it as `readonly ReminderPreset[]`, which is assignable — do not remove the `as const`.

- [ ] **Step 6: Verify typecheck and lint**

Run from `good-partner/`:

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0.

- [ ] **Step 7: Commit**

```bash
git add studio-gp/schemaTypes/pages/profile/profilePage.ts \
        good-partner/src/utils/sanity/queries/pages.ts \
        good-partner/src/utils/sanity/types/pages.ts \
        good-partner/src/constants/copy.ts
git commit -m "feat(reminders): sanity-authored reminder copy + presets"
```

---

### Task 3: The scheduler

Everything that touches `expo-notifications` or `AsyncStorage`, behind one module. Every call is wrapped: a reminder that fails to schedule must never crash the app.

**Files:**
- Modify: `good-partner/package.json` (via `npx expo install`)
- Modify: `good-partner/app.json` (plugins array)
- Create: `good-partner/src/utils/notifications/schedule.ts`

**Interfaces:**
- Consumes: `nextReminderDates`, `REMINDER_HORIZON_DAYS` from Task 1; `isTodaysActionDone` from Task 1.
- Produces, all from `@/utils/notifications/schedule`:
  - `type ReminderSettings = { enabled: boolean; time: string }`
  - `DEFAULT_REMINDER: ReminderSettings`
  - `type ReminderProgress = { lastCompletedAt: string | null; completedActions: number; totalActions: number } | null | undefined`
  - `readReminderSettings(): Promise<ReminderSettings>`
  - `writeReminderSettings(s: ReminderSettings): Promise<void>`
  - `syncReminders(settings: ReminderSettings, progress: ReminderProgress, content: { title: string; body: string }): Promise<void>`
  - `ensureNotificationPermission(): Promise<boolean>`
  - `hasNotificationPermission(): Promise<boolean>`

- [ ] **Step 1: Install the dependency**

Run from `good-partner/`:

```bash
npx expo install expo-notifications
```

Expected: `expo-notifications` appears in `package.json` dependencies at the SDK-56-compatible version. Do not use `npm install` — `expo install` is what picks the version matching the SDK.

- [ ] **Step 2: Register the config plugin**

In `good-partner/app.json`, add this entry to the `expo.plugins` array, after `"expo-apple-authentication"`:

```json
      [
        "expo-notifications",
        {
          "icon": "./assets/images/android-icon-monochrome.png",
          "color": "#208AEF"
        }
      ],
```

The icon is Android-only (iOS uses the app icon) and reuses the existing monochrome adaptive icon asset. The colour matches the splash background already in this file. `/ios` and `/android` are gitignored — this project uses CNG, so the plugin is applied on the next prebuild and no native files need editing.

- [ ] **Step 3: Write the scheduler**

Create `good-partner/src/utils/notifications/schedule.ts`:

```typescript
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { isTodaysActionDone } from "@/utils/program/done-today";
import { nextReminderDates } from "./reminder-dates";

const STORAGE_KEY = "reminder";
const ANDROID_CHANNEL_ID = "daily-reminder";

export type ReminderSettings = {
  enabled: boolean;
  /** 24-hour "HH:MM" in the device's own timezone. */
  time: string;
};

/** Off by default. A reminder is opt-in — never surprise a new user with one. */
export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  time: "19:00",
};

/** The progress facts the scheduler needs. `null`/`undefined` = no active program. */
export type ReminderProgress =
  | {
      lastCompletedAt: string | null;
      completedActions: number;
      totalActions: number;
    }
  | null
  | undefined;

export type ReminderContent = { title: string; body: string };

// A reminder that arrives while the app is open should still show a banner —
// otherwise it is silently swallowed and the user thinks the feature is broken.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

if (Platform.OS === "android") {
  // Android 8+ drops any notification posted to a channel that does not exist.
  void Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Daily reminder",
    importance: Notifications.AndroidImportance.DEFAULT,
  }).catch(() => {});
}

export async function readReminderSettings(): Promise<ReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return { ...DEFAULT_REMINDER, ...parsed };
  } catch {
    return DEFAULT_REMINDER;
  }
}

export async function writeReminderSettings(
  settings: ReminderSettings,
): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // A preference that fails to persist still applies for this session.
  }
}

export async function hasNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

/** Grants, or asks once if the OS has not been asked yet. */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.status === "granted") return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === "granted";
  } catch {
    return false;
  }
}

async function applySync(
  settings: ReminderSettings,
  progress: ReminderProgress,
  content: ReminderContent,
): Promise<void> {
  try {
    // This module is the only writer, so cancelling everything first keeps the
    // pending set exactly equal to what the current state calls for.
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.enabled) return;
    if (!progress) return;
    if (progress.completedActions >= progress.totalActions) return;
    if (!(await hasNotificationPermission())) return;

    const dates = nextReminderDates(
      new Date(),
      settings.time,
      isTodaysActionDone(progress.lastCompletedAt),
    );

    for (const date of dates) {
      await Notifications.scheduleNotificationAsync({
        content: { title: content.title, body: content.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: ANDROID_CHANNEL_ID,
        },
      });
    }
  } catch {
    // Degraded to "no reminders", the same posture as the RevenueCat paths.
  }
}

// ponytail: serialise, don't dedupe. Two callers can overlap (the hook is
// mounted in both AppShell and the Profile card); interleaved cancel/schedule
// pairs would leave duplicates. Chaining makes the last caller win, which is
// the correct answer since each run starts by cancelling everything. Swap for a
// debounce if this ever runs often enough to matter.
let queue: Promise<void> = Promise.resolve();

export function syncReminders(
  settings: ReminderSettings,
  progress: ReminderProgress,
  content: ReminderContent,
): Promise<void> {
  queue = queue.then(() => applySync(settings, progress, content));
  return queue;
}
```

- [ ] **Step 4: Verify typecheck and lint**

Run from `good-partner/`:

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0. If lint objects to the empty `catch {}` blocks, they are intentional — each already carries a comment explaining the degraded path; do not add `console` calls to satisfy it, the repo removed all dev `console.log`s in Phase 1.

- [ ] **Step 5: Commit**

```bash
git add good-partner/package.json good-partner/bun.lock good-partner/app.json \
        good-partner/src/utils/notifications/schedule.ts
git commit -m "feat(reminders): expo-notifications scheduler"
```

---

### Task 4: The `useReminder` hook

One hook owns settings, permission state and the re-arm effect. It is mounted twice — once in `AppShell` to re-arm on every app open, once in the Profile card for the UI.

> **Superseded, 2026-07-29 — the code block in Step 1 below is wrong; see commit `6df6bbe` for what shipped.** Review of this task found that the `useState` prescribed here is a Critical defect: the two mounts each held a private copy of the settings, and because `applySync` cancels every pending notification *before* it checks `settings.enabled`, the `AppShell` instance re-firing with a stale `enabled: false` silently wiped a reminder the Profile card had just scheduled. Serialising `syncReminders` is not sufficient — the instances must also *share* the settings. Per the human's ruling the settings now live in the react-query cache under an exported `reminderQueryKey`, written through `setQueryData` alongside `writeReminderSettings`, and the sync effect is gated on the query having resolved so no app open cancels the window while holding a default nobody chose. The permission check on mount (finding 3) landed in the same commit. The public interface is unchanged, so Tasks 5 and 6 are unaffected.

**Files:**
- Create: `good-partner/src/hooks/use-reminder.ts`

**Interfaces:**
- Consumes: everything Task 3 produces; `ReminderPreset` from Task 2; the existing `useProfilePage()` from `@/hooks/use-pages` and `useUserProgress()` from `@/hooks/use-user-progress`.
- Produces `useReminder(): { settings: ReminderSettings; presets: readonly ReminderPreset[]; denied: boolean; setEnabled(next: boolean): void; setTime(time: string): void }`

- [ ] **Step 1: Write the hook**

Create `good-partner/src/hooks/use-reminder.ts`:

```typescript
import { useCallback, useEffect, useState } from "react";
import { Copy } from "@/constants/copy";
import { useProfilePage } from "@/hooks/use-pages";
import { useUserProgress } from "@/hooks/use-user-progress";
import {
  DEFAULT_REMINDER,
  ensureNotificationPermission,
  readReminderSettings,
  syncReminders,
  writeReminderSettings,
  type ReminderSettings,
} from "@/utils/notifications/schedule";
import type { ReminderPreset } from "@/utils/sanity/types/pages";

/**
 * Owns the reminder preference and keeps the scheduled window in step with it.
 *
 * Mounted in `AppShell` (so the rolling window is re-armed on every app open)
 * and in the Profile card (for the switch). Two instances is fine: the sync in
 * `schedule.ts` is serialised, and each run cancels everything before it
 * schedules, so the last writer wins with the correct set.
 */
export function useReminder() {
  const { data: page } = useProfilePage();
  const { data: progress } = useUserProgress();

  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER);
  const [denied, setDenied] = useState(false);

  const presets: readonly ReminderPreset[] = page?.reminderPresets?.length
    ? page.reminderPresets
    : Copy.profile.reminderPresets;

  const title =
    page?.reminderNotificationTitle ?? Copy.profile.reminderNotificationTitle;
  const body =
    page?.reminderNotificationBody ?? Copy.profile.reminderNotificationBody;

  useEffect(() => {
    let active = true;
    readReminderSettings().then((stored) => {
      if (active) setSettings(stored);
    });
    return () => {
      active = false;
    };
  }, []);

  // Re-arms whenever the preference, the progress or the copy changes. The
  // completion mutation on Today writes `userProgressQueryKey` through
  // `setQueryData`, so finishing an action lands here and drops today's
  // reminder without Today needing to know this feature exists.
  useEffect(() => {
    void syncReminders(settings, progress, { title, body });
  }, [settings, progress, title, body]);

  const persist = useCallback((next: ReminderSettings) => {
    setSettings(next);
    void writeReminderSettings(next);
  }, []);

  const setEnabled = useCallback(
    (next: boolean) => {
      if (!next) {
        setDenied(false);
        persist({ ...settings, enabled: false });
        return;
      }
      void ensureNotificationPermission().then((granted) => {
        setDenied(!granted);
        if (granted) persist({ ...settings, enabled: true });
      });
    },
    [persist, settings],
  );

  const setTime = useCallback(
    (time: string) => persist({ ...settings, time }),
    [persist, settings],
  );

  return { settings, presets, denied, setEnabled, setTime };
}
```

- [ ] **Step 2: Verify typecheck and lint**

Run from `good-partner/`:

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0. Every hook is called before any return, which is what the React Compiler lint rules require here.

- [ ] **Step 3: Commit**

```bash
git add good-partner/src/hooks/use-reminder.ts
git commit -m "feat(reminders): useReminder hook"
```

---

### Task 5: The Profile card

**Files:**
- Create: `good-partner/src/components/reminder-card.tsx`
- Modify: `good-partner/src/app/profile.tsx`

**Interfaces:**
- Consumes: `useReminder()` from Task 4; `ProfilePage` fields and `Copy.profile.reminder*` from Task 2; the existing `Surface`, `Pill`, `ThemedText` components.
- Produces: `<ReminderCard page={...} />` where `page` is the loaded `ProfilePage`.

- [ ] **Step 1: Write the card**

Create `good-partner/src/components/reminder-card.tsx`:

```typescript
import { Linking, Switch, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Link } from "@/components/ui/link";
import { Pill } from "@/components/ui/pill";
import { Surface } from "@/components/ui/surface";
import { Copy } from "@/constants/copy";
import { TokenHex } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReminder } from "@/hooks/use-reminder";
import type { ProfilePage } from "@/utils/sanity/types/pages";

export function ReminderCard({ page }: { page: ProfilePage }) {
  const { settings, presets, denied, setEnabled, setTime } = useReminder();
  const scheme = useColorScheme();
  const tokens = scheme === "dark" ? TokenHex.dark : TokenHex.light;

  const deniedState = page.reminderDeniedState ?? Copy.profile.reminderDeniedState;

  return (
    <Surface className="gap-4">
      <View className="flex-row items-start gap-4">
        <View className="flex-1 gap-1">
          <ThemedText type="smallBold">
            {page.reminderTitle ?? Copy.profile.reminderTitle}
          </ThemedText>
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {page.reminderSubtitle ?? Copy.profile.reminderSubtitle}
          </ThemedText>
        </View>
        <Switch
          value={settings.enabled}
          onValueChange={setEnabled}
          trackColor={{ true: tokens.primary }}
          accessibilityLabel={page.reminderTitle ?? Copy.profile.reminderTitle}
        />
      </View>

      {denied ? (
        <View className="gap-2 border-t border-border/50 dark:border-border-dark/50 pt-4">
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {deniedState.heading}
          </ThemedText>
          <Link onPress={() => Linking.openSettings().catch(() => {})}>
            {deniedState.cta ?? Copy.profile.reminderDeniedState.cta}
          </Link>
        </View>
      ) : settings.enabled ? (
        <View className="flex-row flex-wrap gap-2">
          {presets.map((preset) => (
            <Pill
              key={preset.time}
              selected={preset.time === settings.time}
              onPress={() => setTime(preset.time)}
            >
              {preset.label}
            </Pill>
          ))}
        </View>
      ) : null}
    </Surface>
  );
}
```

`TokenHex.light.primary` / `TokenHex.dark.primary` already exist (`good-partner/src/constants/theme.ts:17` and `:25`) — `trackColor` needs a raw hex because `Switch` is a native component NativeWind cannot style, which is exactly what `TokenHex` is for.

- [ ] **Step 2: Render it on Profile**

In `good-partner/src/app/profile.tsx`, add the import alongside the other component imports:

```typescript
import { ReminderCard } from "@/components/reminder-card";
```

and insert the card into the returned JSX between the strength/focus `Surface` block and the `isRevenueCatConfigured` block — that is, immediately after the closing `) : null}` of the `{strongest || focus ? (` expression:

```tsx
      <ReminderCard page={c} />
```

`c` is already in scope (`const c = page.data;`) and is non-null past the error guard.

- [ ] **Step 3: Verify typecheck and lint**

Run from `good-partner/`:

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0.

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/components/reminder-card.tsx good-partner/src/app/profile.tsx
git commit -m "feat(reminders): reminder card on profile"
```

---

### Task 6: Re-arm on app open, then verify on device

**Files:**
- Modify: `good-partner/src/app/_layout.tsx` (`AppShell`)
- Modify: `CLAUDE.md` (Checks list, Phase 3 status)

**Interfaces:**
- Consumes: `useReminder()` from Task 4.
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Mount the hook in `AppShell`**

In `good-partner/src/app/_layout.tsx`, add the import alongside the other hook imports:

```typescript
import { useReminder } from '@/hooks/use-reminder'
```

and call it inside `AppShell`, immediately after the `useState` line and **before** the `if (authLoading || configLoading)` early return — hooks must all run before any return:

```typescript
  // Re-arms the rolling reminder window on every app open, and again whenever
  // the progress query changes (which the Today completion mutation does).
  useReminder()
```

- [ ] **Step 2: Verify typecheck and lint**

Run from `good-partner/`:

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0.

- [ ] **Step 3: Run the logic check**

Run from `good-partner/`:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/notifications/reminder-dates.check.mjs
```

Expected: `reminder-dates: 29 checks passed`

- [ ] **Step 4: Device verification**

Local notifications are unreliable in Expo Go on SDK 56, so this needs a dev build. Run from `good-partner/`:

```bash
npx expo run:ios
```

Then walk this list — every item must be confirmed by observation, not assumed:

1. Profile shows the reminder card, switch off, no time pills.
2. Toggle on → the iOS permission dialog appears → accept → three time pills appear, Evening selected.
3. Tap Morning → the selection moves.
4. Toggle off → pills disappear.
5. Toggle on, accept, then background the app and check Settings → Notifications → good-partner is enabled.
6. Deny case: delete the app, reinstall, toggle on, **decline** the dialog → the switch returns to off and the "notifications are turned off" line with the Open settings link appears; tapping it opens iOS Settings for the app.
7. **Recovery from denied** (added after the final review — this path had no coverage and was broken until `cfdc2e3`): from the denied state, tap "Open settings", enable notifications in iOS Settings, swipe back to the app. The banner must clear, the pills must appear, and the window must actually be armed — not just the UI updating.
8. **Offline launch** (added after the final review — this was the Critical it found, fixed in `b1b1ed8`/`cfdc2e3`): arm reminders, force-quit, enable airplane mode, relaunch, then background and foreground the app. The pending notifications must **survive**. This is the case where a stale `progress === undefined` used to cancel the entire window with nothing left to re-arm it, so it is the single most important item on this list.

The reminder itself firing at the chosen time is not practical to observe in a single session. To verify the schedule without waiting, temporarily add `"00:01"`-style presets in Sanity (they take effect on the next app open, no rebuild needed), or add a throwaway `console.log((await Notifications.getAllScheduledNotificationsAsync()).length)` at the end of `applySync` and confirm it prints 13 or 14 — **remove it before committing**, the repo is at zero lint warnings and has no `console.log`s.

- [ ] **Step 5: Update `CLAUDE.md`**

Add the new check to the **Checks** list, after the `compute-day` entry:

```markdown
- Reminder window (`reminder-dates` + `done-today`): `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/notifications/reminder-dates.check.mjs` (from `good-partner/`)
```

Replace the Phase 3 push-notifications line:

```markdown
- [ ] **Push notifications:** Add `expo-notifications`, request permissions, store device tokens, and trigger daily-action reminders.
```

with:

```markdown
- [x] **Daily reminders:** (2026-07-29) Local-only, opt-in, off by default — `expo-notifications` schedules a rolling 14-day window of one-shot `DATE` triggers, re-armed on every app open and whenever the progress query changes. No `device_tokens` table, no Edge Function, no APNs/FCM credentials: everything needed to decide whether to notify is already on-device in `progress.lastCompletedAt`. Pure window logic in `src/utils/notifications/reminder-dates.ts` (with a `.check.mjs`), all `expo-notifications` calls behind `src/utils/notifications/schedule.ts`, preference in AsyncStorage, copy and preset times authored on Sanity's `profilePage`. Design: `docs/superpowers/specs/2026-07-29-daily-reminders-design.md`.
      **Not covered — needs a server:** re-engaging users who have not opened the app in over two weeks (the window lapses), remotely changing reminder copy for already-scheduled notifications, and naming the day's action in the body (`current_day` advances on completion, not by date, so date→action is unknowable at schedule time).
```

And remove `- [ ] Push notifications setup` from the **Not done / partial** list.

- [ ] **Step 6: Commit**

```bash
git add good-partner/src/app/_layout.tsx CLAUDE.md
git commit -m "feat(reminders): re-arm on app open; document"
```

---

## Deferred

Named here so they are decisions, not oversights:

- **Server push.** Add when reminders must change remotely, or to reach users lapsed beyond the 14-day window. That is a `device_tokens` table + RLS, a `pg_cron` job or Edge Function hitting the Expo Push API, and APNs/FCM credentials in EAS.
- **Onboarding opt-in step.** Better opt-in rate; needs a new Sanity step type and a branch in the polymorphic step switch.
- **Per-minute time selection** via `@expo/ui`'s `DateTimePicker`. The presets are already Sanity-editable, which covers most of the need.
- **Snooze, streak-risk warnings, week-complete celebrations as notifications.**
