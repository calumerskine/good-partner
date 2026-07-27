# Program Detail Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a program detail screen accessible by tapping any program card on the Programs tab, showing full program info including dimensions, unlock condition, and week-by-week breakdown.

**Architecture:** Convert `programs.tsx` to a folder-based stack route (`programs/`), with `_layout.tsx` providing a headerless Stack navigator, `index.tsx` hosting the existing list with pressable cards, and `[id].tsx` rendering the detail. The detail screen sources its data from the already-cached `usePrograms()` result — no new fetch needed.

**Tech Stack:** Expo Router v56 (file-based routing, Stack, useLocalSearchParams), React Query (react-query), NativeWind/Tailwind class styling, react-native Pressable.

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/app/programs.tsx` | **Delete** | Replaced by folder |
| `src/app/programs/_layout.tsx` | **Create** | Stack navigator for the Programs tab |
| `src/app/programs/index.tsx` | **Create** | List screen — existing code + pressable cards |
| `src/app/programs/[id].tsx` | **Create** | Detail screen |

---

### Task 1: Create the programs folder stack layout

**Files:**
- Create: `src/app/programs/_layout.tsx`

- [ ] **Step 1: Create the layout file**

```tsx
import { Stack } from "expo-router";

export default function ProgramsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/programs/_layout.tsx
git commit -m "feat: add programs stack layout"
```

---

### Task 2: Move programs.tsx → programs/index.tsx with pressable cards

**Files:**
- Create: `src/app/programs/index.tsx`
- Delete: `src/app/programs.tsx`

The list screen is identical to the old `programs.tsx` with two changes:
1. `ProgramCard` wraps in a `Pressable` that pushes to the detail route.
2. The locked opacity is moved to the `Pressable` so the touch target is still full-size.

- [ ] **Step 1: Create `src/app/programs/index.tsx`**

```tsx
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ThemedText } from "@/components/themed-text";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import type { Program } from "@/utils/sanity/types/program";
import { Screen } from "@/components/screen";
import { cn } from "@/utils/cn";

function ProgramCard({
  program,
  isUnlocked,
}: {
  program: Program;
  isUnlocked: boolean;
}) {
  return (
    <Pressable
      onPress={() => router.push(`/programs/${program._id}`)}
      className={cn("rounded-2xl p-5 gap-1.5", !isUnlocked && "opacity-40")}
    >
      <View className="flex-row justify-between items-center">
        <ThemedText type="smallBold" className="flex-1">
          {program.name}
        </ThemedText>
        {!isUnlocked && (
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            Locked
          </ThemedText>
        )}
      </View>
      <View className="flex-row justify-between">
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {program.primaryDimension}
        </ThemedText>
        {program.weeks.length > 0 && (
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {program.weeks.length} weeks
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}

export default function ProgramsScreen() {
  const { data: programs, isLoading, isError } = usePrograms();
  const { data: progress } = useUserProgress();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Loading programs…</ThemedText>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Failed to load programs</ThemedText>
      </View>
    );
  }

  return (
    <Screen
      scroll
      padding={{ top: 32, x: 16 }}
      contentContainerStyle={{ padding: 16, gap: 24 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <ThemedText type="subtitle">Programs</ThemedText>
      {programs?.map((program) => {
        const isUnlocked =
          program.programId === 1 || program.programId === progress?.programId;
        return (
          <ProgramCard
            key={program._id}
            program={program}
            isUnlocked={isUnlocked}
          />
        );
      })}
      {!programs?.length && (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          No programs found — add program documents in Sanity Studio
        </ThemedText>
      )}
    </Screen>
  );
}
```

- [ ] **Step 2: Delete the old flat file**

```bash
rm src/app/programs.tsx
```

- [ ] **Step 3: Commit**

```bash
git add src/app/programs/index.tsx src/app/programs/_layout.tsx
git rm src/app/programs.tsx
git commit -m "feat: convert programs to stack folder, make cards pressable"
```

---

### Task 3: Build the program detail screen

**Files:**
- Create: `src/app/programs/[id].tsx`

The screen:
- Reads `id` from route params (this is `program._id`, a Sanity document ID).
- Finds the matching program in the cached `usePrograms()` data.
- Computes `isUnlocked` the same way as the list screen.
- Renders: back button row → name + lock badge → dimension pills → unlock condition → weeks list.
- Handles loading, error, and not-found states.

Intensity badge colours (Tailwind):
- `easy` → `bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300`
- `moderate` → `bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300`
- `vulnerable` → `bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300`

- [ ] **Step 1: Create `src/app/programs/[id].tsx`**

```tsx
import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ThemedText } from "@/components/themed-text";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { Screen } from "@/components/screen";
import { cn } from "@/utils/cn";
import type { ProgramWeek } from "@/utils/sanity/types/program";

const intensityStyles: Record<
  ProgramWeek["intensityTarget"],
  { badge: string; label: string }
> = {
  easy: {
    badge: "bg-green-100 dark:bg-green-900",
    label: "text-green-700 dark:text-green-300",
  },
  moderate: {
    badge: "bg-amber-100 dark:bg-amber-900",
    label: "text-amber-700 dark:text-amber-300",
  },
  vulnerable: {
    badge: "bg-rose-100 dark:bg-rose-900",
    label: "text-rose-700 dark:text-rose-300",
  },
};

function IntensityBadge({ intensity }: { intensity: ProgramWeek["intensityTarget"] }) {
  const styles = intensityStyles[intensity];
  return (
    <View className={cn("rounded-full px-2.5 py-0.5", styles.badge)}>
      <ThemedText type="small" className={styles.label}>
        {intensity}
      </ThemedText>
    </View>
  );
}

function WeekCard({ week }: { week: ProgramWeek }) {
  return (
    <View className="rounded-2xl p-4 gap-2 bg-canvas-subtle dark:bg-canvas-subtle-dark">
      <View className="flex-row justify-between items-center">
        <ThemedText type="smallBold">
          Week {week.weekNumber}: {week.theme}
        </ThemedText>
        {week.intensityTarget && (
          <IntensityBadge intensity={week.intensityTarget} />
        )}
      </View>
      <ThemedText
        type="small"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {week.primaryFocus}
      </ThemedText>
      {week.supportingFocus && (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {week.supportingFocus}
        </ThemedText>
      )}
    </View>
  );
}

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: programs, isLoading, isError } = usePrograms();
  const { data: progress } = useUserProgress();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Loading…</ThemedText>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Failed to load programs</ThemedText>
      </View>
    );
  }

  const program = programs?.find((p) => p._id === id);

  if (!program) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">Program not found</ThemedText>
      </View>
    );
  }

  const isUnlocked =
    program.programId === 1 || program.programId === progress?.programId;

  return (
    <Screen
      scroll
      padding={{ top: 16, x: 16 }}
      contentContainerStyle={{ padding: 16, gap: 24 }}
      edges={["top", "left", "right", "bottom"]}
    >
      {/* Back */}
      <Pressable onPress={() => router.back()} className="self-start -ml-1">
        <ThemedText
          type="small"
          className="text-primary dark:text-primary-dark"
        >
          ← Programs
        </ThemedText>
      </Pressable>

      {/* Header */}
      <View className="gap-1">
        <View className="flex-row justify-between items-start">
          <ThemedText type="subtitle" className="flex-1">
            {program.name}
          </ThemedText>
          {!isUnlocked && (
            <View className="rounded-full px-2.5 py-0.5 bg-canvas-subtle dark:bg-canvas-subtle-dark ml-2 mt-2">
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                Locked
              </ThemedText>
            </View>
          )}
        </View>

        {/* Dimension pills */}
        <View className="flex-row gap-2 flex-wrap mt-1">
          <View className="rounded-full px-3 py-1 bg-primary dark:bg-primary-dark">
            <ThemedText type="small" className="text-canvas dark:text-canvas-dark">
              {program.primaryDimension}
            </ThemedText>
          </View>
          <View className="rounded-full px-3 py-1 border border-primary dark:border-primary-dark">
            <ThemedText
              type="small"
              className="text-primary dark:text-primary-dark"
            >
              {program.supportingDimension}
            </ThemedText>
          </View>
        </View>

        {/* Unlock condition */}
        {program.unlockCondition ? (
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark mt-1"
          >
            {program.unlockCondition}
          </ThemedText>
        ) : null}
      </View>

      {/* Weeks */}
      {program.weeks.length > 0 ? (
        <View className="gap-3">
          <ThemedText type="smallBold">
            {program.weeks.length} week{program.weeks.length !== 1 ? "s" : ""}
          </ThemedText>
          {program.weeks.map((week) => (
            <WeekCard key={week.weekNumber} week={week} />
          ))}
        </View>
      ) : (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          No weeks added yet
        </ThemedText>
      )}
    </Screen>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/programs/\[id\].tsx
git commit -m "feat: add program detail screen"
```

---

## Self-Review Checklist

- [x] Stack layout created — NativeTabs `name="programs"` resolves to `programs/index.tsx` after folder conversion.
- [x] `usePrograms()` cache reused in detail — no duplicate fetch.
- [x] Lock state computed identically in both list and detail.
- [x] `intensityTarget` typed as `ProgramWeek["intensityTarget"]` — consistent with `types/program.ts`.
- [x] `scroll` prop passed to `Screen` on both list and detail so long week lists don't clip.
- [x] No TBDs or placeholders — all code is complete.
