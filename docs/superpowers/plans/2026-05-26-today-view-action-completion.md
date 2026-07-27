# Today View & Action Completion Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure the Today view to show current program + granular progress + current action + previous days history + time-gated "come back tomorrow" state.

**Architecture:** Fix the hardcoded `todayActionId` by resolving it from Sanity program data, compute week/day info client-side from `currentDay` + program weeks, and add calendar-day time-gating with a 4-hour safety floor. The Today view combines data from Supabase (progress, completions, events) and Sanity (program, action) into a single scrollable screen.

**Tech Stack:** React Native (Expo), Supabase, Sanity (GROQ), react-query, Tailwind/NativeWind

---

## File Structure

| File | Action | Responsibility |
|------|--------|---------------|
| `src/utils/supabase/api/onboarding.ts` | Modify | Fix `total_days` calc |
| `src/utils/supabase/types/user-progress.ts` | Modify | Remove computed fields, add `currentDay`, `lastCompletedAt` |
| `src/utils/supabase/api/user-progress.ts` | Modify | Remove hardcoded `todayActionId`, add `lastCompletedAt` query |
| `src/utils/sanity/queries/action.ts` | Modify | GROQ: `_id == $id` → `actionId == $actionId` |
| `src/utils/sanity/api/action.ts` | Modify | Rename param `id` → `actionId` |
| `src/hooks/use-action.ts` | Modify | Rename param `id` → `actionId` |
| `src/utils/program/compute-day.ts` | Create | `computeCurrentDayInfo` utility |
| `src/utils/supabase/api/completions.ts` | Create | `fetchCompletedActions` API |
| `src/utils/supabase/types/completions.ts` | Create | `CompletedAction` type |
| `src/hooks/use-completions.ts` | Create | `useCompletedActions` hook |
| `src/app/today.tsx` | Modify | Full view restructure |

---

### Task 1: Fix `enrollInProgram` total_days calc

**Files:**
- Modify: `src/utils/supabase/api/onboarding.ts:67`

- [ ] **Change `total_days` from `* 7` to `* 5`**

```ts
const insert: UserProgramInsert = {
  user_id: userId,
  program_id: program.programId,
  program_name: program.name,
  week_theme: program.weeks[0]?.theme ?? null,
  total_days: program.weeks.length * 5,   // was * 7 — align with 5-day week
  status: "active",
};
```

---

### Task 2: Fix Sanity action query to use `actionId`

**Files:**
- Modify: `src/utils/sanity/queries/action.ts:2`
- Modify: `src/utils/sanity/api/action.ts:7`
- Modify: `src/hooks/use-action.ts:6`

- [ ] **Update GROQ query to filter by `actionId` instead of `_id`**

File: `src/utils/sanity/queries/action.ts`
```groq
export const actionQuery = /* groq */ `
  *[_type == "action" && actionId == $actionId][0] {
    _id,
    actionId,
    title,
    description,
    rationale,
    sources,
    primaryDimensionTag,
    livingSituationTag,
    relationshipStateTag,
    momentTag,
    intensityLevel
  }
`;
```

- [ ] **Update API to use `actionId` param name**

File: `src/utils/sanity/api/action.ts`
```ts
import { client } from '@/utils/sanity/client'
import { actionQuery } from '@/utils/sanity/queries/action'
import type { Action } from '@/utils/sanity/types/action'

export const actionQueryKey = (actionId: string) => ['action', actionId] as const

export async function fetchAction(actionId: string): Promise<Action | null> {
  return client.fetch<Action | null>(actionQuery, { actionId })
}
```

- [ ] **Update hook to use `actionId` param name**

File: `src/hooks/use-action.ts`
```ts
import { useQuery } from 'react-query'
import { actionQueryKey, fetchAction } from '@/utils/sanity/api/action'

export function useAction(actionId: string | undefined) {
  return useQuery(
    actionQueryKey(actionId ?? ''),
    () => fetchAction(actionId!),
    { enabled: !!actionId }
  )
}
```

---

### Task 3: Update `UserProgress` type

**Files:**
- Modify: `src/utils/supabase/types/user-progress.ts`

- [ ] **Replace type to use `currentDay` and `lastCompletedAt`**

File: `src/utils/supabase/types/user-progress.ts`
```ts
export type UserProgress = {
  programId: number
  programName: string
  currentDay: number
  totalActions: number
  completedActions: number
  lastCompletedAt: string | null
}
```

---

### Task 4: Update `fetchUserProgress` to remove hardcoded actionId and add lastCompletedAt

**Files:**
- Modify: `src/utils/supabase/api/user-progress.ts`

- [ ] **Remove hardcoded `todayActionId`, add `lastCompletedAt` query**

File: `src/utils/supabase/api/user-progress.ts`
```ts
import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

export const userProgressQueryKey = ["user-progress"] as const;

async function ensureDevSession() {
  // if (!__DEV__) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    const res = await supabase.auth.signInWithPassword({
      email: "test@goodpartner.local",
      password: "password123",
    });
  }
}

export async function fetchUserProgress(): Promise<UserProgress | null> {
  await ensureDevSession();
  const enrollment = await supabase
    .from("user_programs")
    .select(
      "user_id, program_id, program_name, current_day, total_days",
    )
    .eq("status", "active")
    .maybeSingle();

  if (enrollment.error) throw enrollment.error;
  if (!enrollment.data) return null;

  const { user_id, program_id, program_name, current_day, total_days } =
    enrollment.data;

  const { count, error: countError } = await supabase
    .from("user_action_completions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user_id)
    .eq("program_id", program_id);

  if (countError) throw countError;

  const { data: lastCompletion, error: lastError } = await supabase
    .from("user_action_completions")
    .select("completed_at")
    .eq("user_id", user_id)
    .eq("program_id", program_id)
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastError) throw lastError;

  return {
    programId: program_id,
    programName: program_name,
    currentDay: current_day,
    completedActions: count ?? 0,
    totalActions: total_days,
    lastCompletedAt: lastCompletion?.completed_at ?? null,
  };
}
```

---

### Task 5: Create `computeCurrentDayInfo` utility

**Files:**
- Create: `src/utils/program/compute-day.ts`

- [ ] **Create the utility with safe bounds handling**

File: `src/utils/program/compute-day.ts`
```ts
import type { Program } from "@/utils/sanity/types/program";

export type CurrentDayInfo = {
  weekNumber: number;
  weekTheme: string;
  dayInWeek: number;
  actionId: string | null;
};

export function computeCurrentDayInfo(
  currentDay: number,
  program: Program,
): CurrentDayInfo {
  const totalDays = program.weeks.length * 5;
  const clampedDay = Math.min(Math.max(1, currentDay), totalDays);
  const weekIndex = Math.floor((clampedDay - 1) / 5);
  const dayInWeek = ((clampedDay - 1) % 5) + 1;
  const week = program.weeks[weekIndex];

  return {
    weekNumber: weekIndex + 1,
    weekTheme: week?.theme ?? "",
    dayInWeek,
    actionId: week?.actions?.[dayInWeek - 1] ?? null,
  };
}
```

---

### Task 6: Create completed actions API and type

**Files:**
- Create: `src/utils/supabase/types/completions.ts`
- Create: `src/utils/supabase/api/completions.ts`

- [ ] **Create the `CompletedAction` type**

File: `src/utils/supabase/types/completions.ts`
```ts
export type CompletedAction = {
  id: string;
  userId: string;
  programId: number;
  dayNumber: number;
  actionId: string;
  completedAt: string;
};
```

- [ ] **Create the completions API**

File: `src/utils/supabase/api/completions.ts`
```ts
import { supabase } from "@/utils/supabase/client";
import type { CompletedAction } from "@/utils/supabase/types/completions";

export const completedActionsQueryKey = (programId: number) =>
  ["completed-actions", programId] as const;

export async function fetchCompletedActions(
  programId: number,
): Promise<CompletedAction[]> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return [];

  const { data, error } = await supabase
    .from("user_action_completions")
    .select("*")
    .eq("user_id", session.user.id)
    .eq("program_id", programId)
    .order("day_number", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    programId: row.program_id,
    dayNumber: row.day_number,
    actionId: row.action_id,
    completedAt: row.completed_at,
  }));
}
```

---

### Task 7: Create `useCompletedActions` hook

**Files:**
- Create: `src/hooks/use-completions.ts`

- [ ] **Create the hook**

File: `src/hooks/use-completions.ts`
```ts
import { useQuery } from "react-query";
import {
  completedActionsQueryKey,
  fetchCompletedActions,
} from "@/utils/supabase/api/completions";

export function useCompletedActions(programId: number | undefined) {
  return useQuery(
    completedActionsQueryKey(programId ?? 0),
    () => fetchCompletedActions(programId!),
    { enabled: programId != null },
  );
}
```

---

### Task 8: Restructure Today view

**Files:**
- Modify: `src/app/today.tsx`

- [ ] **Replace the Today screen with the full restructured view**

File: `src/app/today.tsx`
```tsx
import { useState, useMemo } from "react";
import { View } from "react-native";
import { useMutation, useQueryClient } from "react-query";
import { SunIcon, ChevronDown, ChevronRight, CheckCircle } from "lucide-react-native";
import { ThemedText } from "@/components/themed-text";
import { usePrograms } from "@/hooks/use-programs";
import { useAction } from "@/hooks/use-action";
import { useUserProgress } from "@/hooks/use-user-progress";
import { useCompletedActions } from "@/hooks/use-completions";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/screen";
import { Collapsible } from "@/components/ui/collapsible";
import { useTodayPage } from "@/hooks/use-pages";
import { supabase } from "@/utils/supabase/client";
import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

function isTodaysActionDone(lastCompletedAt: string | null): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt).getTime();
  const now = Date.now();
  const hoursSinceCompletion = (now - completed) / 1000 / 60 / 60;
  if (hoursSinceCompletion < 4) return true;
  return new Date(lastCompletedAt).toDateString() === new Date().toDateString();
}

export default function TodayScreen() {
  const page = useTodayPage();
  const { data: progress, isLoading: progressLoading } = useUserProgress();
  const { data: programs, isLoading: programsLoading } = usePrograms();

  const program = useMemo(() => {
    if (!programs || !progress) return null;
    return programs.find((p) => p.programId === progress.programId) ?? null;
  }, [programs, progress]);

  const currentDayInfo = useMemo(() => {
    if (!program || !progress) return null;
    return computeCurrentDayInfo(progress.currentDay, program);
  }, [program, progress]);

  const { data: action, isLoading: actionLoading } = useAction(
    currentDayInfo?.actionId ?? undefined,
  );

  const { data: completedActions, isLoading: completionsLoading } =
    useCompletedActions(progress?.programId);

  const isLoading = progressLoading || programsLoading || actionLoading || completionsLoading;

  if (page.isLoading || isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          Loading…
        </ThemedText>
      </View>
    );
  }

  if (!progress) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">No active program — complete onboarding to get started</ThemedText>
      </View>
    );
  }

  const isProgramComplete = progress.completedActions >= progress.totalActions;
  const doneToday = isTodaysActionDone(progress.lastCompletedAt);
  const progressPercent =
    progress.totalActions > 0 ? progress.completedActions / progress.totalActions : 0;
  const nextDay = progress.currentDay;

  const [showEvents, setShowEvents] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const queryClient = useQueryClient();

  const completeAction = useMutation({
    mutationFn: async () => {
      if (!progress) return;
      const { error } = await supabase.from("user_action_completions").insert({
        user_id:
          (await supabase.auth.getSession()).data.session?.user.id ?? "",
        program_id: progress.programId,
        day_number: progress.completedActions + 1,
        action_id: currentDayInfo?.actionId ?? "",
      });
      if (error) throw error;
    },
    retry: 2,
    onSuccess: () => {
      queryClient.setQueryData(userProgressQueryKey, (old: UserProgress | null) => {
        if (!old) return old;
        return {
          ...old,
          completedActions: old.completedActions + 1,
          lastCompletedAt: new Date().toISOString(),
          currentDay: old.currentDay + 1,
        };
      });
      queryClient.invalidateQueries(eventQueueQueryKey);
      queryClient.invalidateQueries(completedActionsQueryKey(progress!.programId));
      setShowEvents(true);
    },
    onError: () => {
      queryClient.invalidateQueries(userProgressQueryKey);
    },
  });

  return (
    <View className="flex-1">
      <Screen padding={{ top: 32, x: 24 }}>
        {/* Program header */}
        <View className="gap-4">
          <View className="gap-1">
            <ThemedText type="subtitle">
              {program?.name ?? progress.programName}
            </ThemedText>
            {program && (
              <View className="flex-row gap-2 flex-wrap">
                <View className="rounded-full px-3 py-1 bg-primary/20 dark:bg-primary-dark/20">
                  <ThemedText type="small" className="text-primary dark:text-primary-dark">
                    {program.primaryDimension}
                  </ThemedText>
                </View>
                {program.supportingDimension && (
                  <View className="rounded-full px-3 py-1 border border-primary/30 dark:border-primary-dark/30">
                    <ThemedText type="small" className="text-primary dark:text-primary-dark">
                      {program.supportingDimension}
                    </ThemedText>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Progress row */}
          {currentDayInfo && (
            <View className="gap-1">
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                Week {currentDayInfo.weekNumber} · {currentDayInfo.weekTheme}
              </ThemedText>
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                Day {currentDayInfo.dayInWeek} of {progress.totalActions}
              </ThemedText>
            </View>
          )}

          {/* Progress bar */}
          <View className="gap-2 flex flex-row items-center justify-between">
            <View className="h-2 rounded overflow-hidden bg-canvas-subtle dark:bg-canvas-subtle-dark flex-1">
              <View
                style={{ width: `${progressPercent * 100}%` }}
                className="h-full rounded bg-primary dark:bg-primary-dark"
              />
            </View>
            <ThemedText
              type="small"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {progress.completedActions}/{progress.totalActions}
            </ThemedText>
          </View>
        </View>

        {/* Today's action card */}
        <View className="mt-6">
          {isProgramComplete ? (
            <View className="rounded-[20px] p-6 gap-4 items-center bg-canvas-subtle dark:bg-canvas-subtle-dark">
              <CheckCircle size={48} color="#22c55e" />
              <ThemedText type="subtitle" className="text-center">
                Program Complete!
              </ThemedText>
              <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
                You've finished {progress.programName}. Reflect on how far you've come.
              </ThemedText>
            </View>
          ) : action ? (
            <View className="rounded-[20px] p-6 gap-5 bg-canvas-subtle dark:bg-canvas-subtle-dark">
              <View className="flex-row items-center gap-2">
                <SunIcon size={16} color="gray" />
                <ThemedText
                  type="small"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {page.data?.actionTitle ?? "Today's Action"}
                </ThemedText>
              </View>
              <ThemedText type="subtitle">{action.title}</ThemedText>
              <ThemedText>{action.description}</ThemedText>

              <View className="mt-4">
                {doneToday ? (
                  <View className="items-center gap-2">
                    <View className="flex-row items-center gap-2">
                      <CheckCircle size={20} color="#22c55e" />
                      <ThemedText className="text-green-600 dark:text-green-400">
                        Day {currentDayInfo?.dayInWeek} complete!
                      </ThemedText>
                    </View>
                    <ThemedText
                      type="small"
                      className="text-content-muted dark:text-content-muted-dark"
                    >
                      Next up: Day {nextDay} — come back tomorrow
                    </ThemedText>
                  </View>
                ) : (
                  <Button
                    onPress={() => completeAction.mutate()}
                    loading={completeAction.isLoading}
                  >
                    Mark as complete
                  </Button>
                )}
              </View>
            </View>
          ) : (
            <View className="rounded-[20px] p-6 gap-3">
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {currentDayInfo?.actionId
                  ? "Action not available — check Sanity"
                  : "No action for today"}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Previous days history */}
        {completedActions && completedActions.length > 0 && (
          <View className="mt-6">
            <Collapsible
              open={historyOpen}
              onOpenChange={setHistoryOpen}
              title={
                <View className="flex-row items-center gap-2">
                  {historyOpen ? <ChevronDown size={16} color="gray" /> : <ChevronRight size={16} color="gray" />}
                  <ThemedText type="smallBold" className="text-content-muted dark:text-content-muted-dark">
                    Completed ({completedActions.length})
                  </ThemedText>
                </View>
              }
            >
              <View className="mt-2 gap-2">
                {completedActions.map((ca) => (
                  <View
                    key={ca.id}
                    className="flex-row items-center justify-between py-2 px-3 rounded-xl bg-canvas-subtle/50 dark:bg-canvas-subtle-dark/50"
                  >
                    <View className="flex-row items-center gap-2 flex-1">
                      <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                        Day {ca.dayNumber}:
                      </ThemedText>
                      <ThemedText type="small" numberOfLines={1} className="flex-1">
                        {ca.actionId}
                      </ThemedText>
                    </View>
                    <CheckCircle size={14} color="#22c55e" />
                  </View>
                ))}
              </View>
            </Collapsible>
          </View>
        )}
      </Screen>

      {showEvents && (
        <View className="absolute inset-0 bg-canvas dark:bg-canvas-dark">
          <EventQueueConsumer onComplete={() => setShowEvents(false)} />
        </View>
      )}
    </View>
  );
}
```

---

### Self-Review Checklist

**1. Spec coverage:**
- [x] Backend fix (`enrollInProgram` `* 7` → `* 5`) → Task 1
- [x] Sanity query fix (`_id` → `actionId`) → Task 2
- [x] `UserProgress` type: remove `todayActionId`, `currentWeek`, `weekTheme`; add `currentDay`, `lastCompletedAt` → Task 3
- [x] `fetchUserProgress`: remove hardcoded actionId, add `lastCompletedAt` query → Task 4
- [x] `computeCurrentDayInfo` utility with safe bounds → Task 5
- [x] Completions API + type → Task 6
- [x] `useCompletedActions` hook → Task 7
- [x] Today view with program header, progress, action card (top), history (below), time-gating, program-complete state, optimistic cache → Task 8
- [x] 4-hour safety floor in time-gating → Task 8 (`isTodaysActionDone`)
- [x] History below action card, not above → Task 8 (layout order)
- [x] Program Complete check before time-gating → Task 8 (state logic order)

**2. Placeholder scan:** No TBDs, TODOs, or incomplete sections.

**3. Type consistency:** All types, function names, and property names are consistent across tasks. `computeCurrentDayInfo` returns `{ weekNumber, weekTheme, dayInWeek, actionId }` and is used consistently.
