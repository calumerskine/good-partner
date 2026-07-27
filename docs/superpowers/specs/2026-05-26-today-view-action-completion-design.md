# Design: Extended Today View & Action Completion Flow

## Problem

The Today view (`today.tsx`) has a hardcoded `todayActionId`, doesn't show previous days' actions, doesn't distinguish "action done today" from "action pending", and uses inconsistent week/day math (`* 7` in enrollment vs `% 5` in the DB trigger).

## Solution

Restructure the Today view to be the daily hub it's meant to be: show the current program, granular progress (week + day), a scrollable history of completed actions, the current action with correct completion state, and calendar-day time-gated "come back tomorrow" messaging.

## Data Flow

```
Sanity (programs, actions)           Supabase (progress, completions, events)
         │                                      │
    usePrograms() ───────────┐           fetchUserProgress()
                              │                    │
                      computeCurrentDayInfo()      │
                         (week, day, actionId)      │
                              │                    │
                         useAction() ←─────────────┘
                              │
                         Today Screen
                              │
                     useCompletedActions() ←─── completions table
```

## Changes

### 1. Backend Fix (`src/utils/supabase/api/onboarding.ts`)

- `total_days: program.weeks.length * 7` → `program.weeks.length * 5`
- Aligns with DB trigger using `day_number % 5 = 0` for week boundaries
- No schema migration needed

### 2. Sanity Query Fix

- `src/utils/sanity/queries/action.ts`: GROQ `_id == $id` → `actionId == $actionId`
- `src/utils/sanity/api/action.ts`: parameter rename `id` → `actionId`
- `src/hooks/use-action.ts`: parameter rename `id` → `actionId`
- The program stores `actionId` strings in `weeks[].actions[]`, not Sanity auto-IDs

### 3. Type Changes (`src/utils/supabase/types/user-progress.ts`)

Remove fields computed client-side:
- Remove `todayActionId` (computed from program data)
- Remove `currentWeek` (computed from `currentDay`)
- Remove `weekTheme` (computed from program weeks)

Add real Supabase fields:
- `currentDay: number` (from `user_programs.current_day`)
- `lastCompletedAt: string | null` (latest completion timestamp)
- Keep: `programId`, `programName`, `completedActions`, `totalActions`

### 4. Progress API (`src/utils/supabase/api/user-progress.ts`)

- Remove hardcoded `todayActionId: "share-a-good-memory"`
- Add query for latest `completed_at` from `user_action_completions`
- `currentWeek` and `weekTheme` no longer returned (computed client-side)

### 5. New Utility (`src/utils/program/compute-day.ts`)

```ts
computeCurrentDayInfo(currentDay: number, program: Program)
// Returns: { weekNumber, weekTheme, dayInWeek, actionId }
// Logic: 5 days per week, actionId from program.weeks[weekIndex].actions[dayInWeek-1]
// Bounds: clamps to program's total days, handles undefined week/action gracefully
```

Implementation sketch with safe bounds:
```ts
export function computeCurrentDayInfo(currentDay: number, program: Program) {
  const totalDays = program.weeks.length * 5;
  const clampedDay = Math.min(Math.max(1, currentDay), totalDays);
  const weekIndex = Math.floor((clampedDay - 1) / 5);
  const dayInWeek = ((clampedDay - 1) % 5) + 1;
  const week = program.weeks[weekIndex];
  return {
    weekNumber: weekIndex + 1,
    weekTheme: week?.theme ?? '',
    dayInWeek,
    actionId: week?.actions?.[dayInWeek - 1] ?? null,
  };
}
```

### 6. New Completions API (`src/utils/supabase/api/completions.ts`)

- Query `user_action_completions` by `userId` + `programId`, ordered by `day_number`
- Returns rows for previous-days history

### 7. New Hook (`src/hooks/use-completions.ts`)

- Wraps completions query with `react-query` and key `["completed-actions", programId]`

### 8. Today View (`src/app/today.tsx`)

**Layout** (scrollable):

```
┌──────────────────────────────────────────┐
│ Program: Showing Up Fully                │
│ presence · initiative                     │
│                                          │
│ Week 1 · Day 4 of 20                    │
│ ████████░░░░░░░░░░ 3/20                 │
│                                          │
│ ┌─ Today's Action ─────────────────────┐ │
│ │ ☀️ Today's Action                    │ │ ← Primary CTA always
│ │ Six second kiss                      │ │   visible at top
│ │ A kiss that lasts for six seconds... │ │
│ │                                      │ │
│ │ [Mark as complete]                   │ │
│ │ ───────────── or ─────────────────── │ │
│ │ ✓ Day 4 complete!                    │ │
│ │   Next up: Day 5 — tomorrow          │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ ▼ Completed (3)                          │ ← Collapsible below
│  Day 1: Morning check-in               ✓ │   the action card
│  Day 2: Express appreciation           ✓ │
│  Day 3: Acknowledge their effort       ✓ │
└──────────────────────────────────────────┘
```

Action card is always at visual top — the primary interactive element stays prominent regardless of how many days the user has completed. History accordion lives below.

**State logic** (checked in priority order):

| Condition | Display |
|-----------|---------|
| Loading | Spinner |
| No enrollment | "Start a program" prompt |
| `currentDay > totalDays` or `completedActions >= totalActions` | **Program Complete** — permanent banner, no "come back tomorrow" loop |
| Action available (`!isTodaysActionDone`) | Action card + "Mark as complete" |
| Action done today (`isTodaysActionDone`) | "Day X complete! Come back tomorrow for Day X+1" |

The "Program Complete" check must come before the time-gating check, so a user who finishes the last action never sees a re-peatable action or an endless "come back tomorrow".

**Time-gating:**

Uses calendar-day comparison in device local timezone, with a safety floor: the action cannot unlock if fewer than 4 hours have passed since the last completion (prevents clock-manipulation speedruns).

```ts
function isTodaysActionDone(lastCompletedAt: string | null): boolean {
  if (!lastCompletedAt) return false;

  const completed = new Date(lastCompletedAt).getTime();
  const now = Date.now();
  const hoursSinceCompletion = (now - completed) / 1000 / 60 / 60;

  // Safety floor: at least 4 hours must have passed (prevents clock manipulation)
  if (hoursSinceCompletion < 4) return true;

  // Primary gate: same calendar day in device local timezone
  return new Date(lastCompletedAt).toDateString() === new Date().toDateString();
}
```
- `completed_at` stored as UTC in Supabase; `toDateString()` converts to device local timezone
- 4-hour safety floor prevents re-completing the same action after rewinding the clock
- Known limitation: can still be gamed by changing timezone + clock, but acceptable for MVP

**Completion mutation** — uses optimistic cache update for instant UI feedback, then invalidates event queue (which we can't predict):

```ts
const completeAction = useMutation({
  mutationFn: async () => {
    const userId = (await supabase.auth.getSession()).data.session?.user.id ?? '';
    const { error } = await supabase.from('user_action_completions').insert({
      user_id: userId,
      program_id: progress!.programId,
      day_number: progress!.completedActions + 1,
      action_id: currentDayInfo.actionId ?? '',
    });
    if (error) throw error;
  },
  retry: 2,
  onMutate: () => {
    // Optimistically update progress cache
    queryClient.setQueryData(userProgressQueryKey, (old: UserProgress | null) => {
      if (!old) return old;
      return {
        ...old,
        completedActions: old.completedActions + 1,
        lastCompletedAt: new Date().toISOString(),
        currentDay: old.currentDay + 1,
      };
    });
  },
  onSuccess: () => {
    // Event queue is unpredictable — must refetch
    queryClient.invalidateQueries(eventQueueQueryKey);
    queryClient.invalidateQueries(completedActionsQueryKey);
    setShowEvents(true);
  },
  onError: () => {
    // Refetch to undo optimistic update
    queryClient.invalidateQueries(userProgressQueryKey);
  },
});
```

### 9. Not Changing

- Event components (`ActionCompleteEvent`, `WeekCompleteEvent`, `ProgramCompleteEvent`)
- `EventQueueConsumer` and event registry
- DB trigger `process_action_completion_events`
- Sanity schemas (action, program, pages)

### Edge Cases

| Case | Behavior |
|------|----------|
| No active program | "Start a program" prompt |
| `actionId` not found in Sanity | Fallback text: "Action not available" |
| Clamped to final action (currentDay > totalDays) | `completedActions >= totalActions` check fires first → shows Program Complete (no infinite re-do loop) |
| Program complete | Event queue shows `program_complete`; view shows permanent completion banner |
| Last action done today | Program Complete blocked → "Program Complete" permanent state (comes before time-gating) |
| Clock manipulated backwards | 4-hour safety floor prevents re-completing same action |
| Timezone transition | `toDateString()` uses device local time; 4-hour floor prevents immediate re-completion |
| Multiple completions same day | `lastCompletedAt` still matches today → "come back tomorrow" |
