# CMS Copy Migration — Move Hardcoded Strings to Sanity

Date: 2026-05-28

## Problem

The today.tsx and profile.tsx screens, plus all event overlay views, contain hardcoded user-facing strings for labels, messages, titles, loading states, empty states, and CTAs. These cannot be edited without a code deploy.

## Scope

This spec covers migrating ~19 unique hardcoded strings across 6 components into Sanity CMS document types. It does **not** cover the `Week {n} · {theme}` or `Day {n} of {total}` format labels — those remain hardcoded.

## Design

### 1. Template interpolation utility

A small utility replaces `{placeholder}` tokens with dynamic values at render time.

**File:** `good-partner/src/utils/template.ts`

```ts
export function replacePlaceholders(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? `{${key}}`));
}
```

### 2. todayPage — new fields

Sanity document type `todayPage` gets these additional string fields:

| Field | Type | Default value | Placeholders |
|-------|------|--------------|--------------|
| `loadingText` | string | `Loading…` | — |
| `emptyStateText` | string | `No active program — complete onboarding to get started` | — |
| `programCompleteTitle` | string | `Program Complete!` | — |
| `programCompleteMessage` | text | `You've finished {programName}. Reflect on how far you've come.` | `{programName}` |
| `dayCompleteText` | string | `Day {dayNumber} complete!` | `{dayNumber}` |
| `nextDayHint` | string | `Next up: Day {nextDay} — come back tomorrow` | `{nextDay}` |
| `ctaLabel` | string | `Mark as complete` | — |
| `actionMissingText` | string | `Action not available — check Sanity` | — |
| `noActionText` | string | `No action for today` | — |
| `historyTitle` | string | `Completed ({count})` | `{count}` |
| `historyItemFormat` | string | `Day {dayNumber}: {actionName}` | `{dayNumber}`, `{actionName}` |

Each field gets a sensible default in the schema so existing documents work without migration.

### 3. profilePage — new fields

| Field | Type | Default |
|-------|------|---------|
| `loadingText` | string | `Loading…` |
| `errorText` | string | `Failed to load profile page` |

### 4. Event content documents

Four new singleton document types, each representing the content for one event overlay. All fields include defaults.

#### 4a. `programCompleteEvent`

| Field | Type | Default | Placeholders |
|-------|------|---------|--------------|
| `title` | string | `Program Complete!` | — |
| `message` | text | `Congratulations! You've completed {programName}. Reflect on how far you've come.` | `{programName}` |
| `buttonLabel` | string | `Back to Today` | — |

#### 4b. `weekCompleteEvent`

| Field | Type | Default | Placeholders |
|-------|------|---------|--------------|
| `title` | string | `Week {weekNumber} Complete!` | `{weekNumber}` |
| `message` | text | `You've finished week {weekNumber} of {programName}. Great work staying consistent!` | `{weekNumber}`, `{programName}` |
| `primaryButtonLabel` | string | `Continue` | — |
| `secondaryButtonLabel` | string | `Back to Today` | — |

The event component receives `isLast` to decide which button to show:
- `isLast` → `secondaryButtonLabel` ("Back to Today")
- not `isLast` → `primaryButtonLabel` ("Continue")

#### 4c. `actionCompleteEvent`

| Field | Type | Default | Placeholders |
|-------|------|---------|--------------|
| `title` | string | `Action Complete!` | — |
| `message` | text | `You've marked today's action as done.` | — |
| `primaryButtonLabel` | string | `Continue` | — |
| `secondaryButtonLabel` | string | `Back to Today` | — |

Same `isLast` logic as week complete.

#### 4d. `placeholderEvent`

| Field | Type | Default | Placeholders |
|-------|------|---------|--------------|
| `title` | string | `Unknown Event` | — |
| `message` | text | `[Unknown event type: {eventType}]` | `{eventType}` |
| `dismissLabel` | string | `Dismiss` | — |

### 5. File changes

#### New files

| File | Contents |
|------|----------|
| `studio-gp/schemaTypes/eventContent/programCompleteEvent.ts` | Sanity schema for `programCompleteEvent` |
| `studio-gp/schemaTypes/eventContent/weekCompleteEvent.ts` | Sanity schema for `weekCompleteEvent` |
| `studio-gp/schemaTypes/eventContent/actionCompleteEvent.ts` | Sanity schema for `actionCompleteEvent` |
| `studio-gp/schemaTypes/eventContent/placeholderEvent.ts` | Sanity schema for `placeholderEvent` |
| `studio-gp/schemaTypes/eventContent/index.ts` | Exports all 4 |
| `good-partner/src/utils/sanity/types/eventContent.ts` | TypeScript types for all 4 event content docs |
| `good-partner/src/utils/sanity/queries/eventContent.ts` | GROQ queries (singleton fetches) |
| `good-partner/src/utils/sanity/api/eventContent.ts` | Fetch functions + query keys |
| `good-partner/src/hooks/use-event-content.ts` | React Query hooks |
| `good-partner/src/utils/template.ts` | `replacePlaceholders()` utility |

#### Modified files

| File | What changes |
|------|-------------|
| `studio-gp/schemaTypes/index.ts` | Import and register event content types |
| `studio-gp/schemaTypes/pages/today/todayPage.ts` | Add 11 new fields |
| `studio-gp/schemaTypes/pages/profile/profilePage.ts` | Add 2 new fields |
| `good-partner/src/utils/sanity/types/pages.ts` | Add new fields to `TodayPage`, `ProfilePage` types |
| `good-partner/src/utils/sanity/queries/pages.ts` | Request new fields in both queries |
| `good-partner/src/app/today.tsx` | Replace all hardcoded strings with `page.data.*` + `replacePlaceholders()` |
| `good-partner/src/app/profile.tsx` | Replace `"Loading…"` with `page.data?.loadingText`, error with `page.data?.errorText` |
| `good-partner/src/components/events/program-complete-event.tsx` | Fetch `programCompleteEvent` content, use it |
| `good-partner/src/components/events/week-complete-event.tsx` | Fetch `weekCompleteEvent` content, use it |
| `good-partner/src/components/events/action-complete-event.tsx` | Fetch `actionCompleteEvent` content, use it |
| `good-partner/src/components/events/placeholder-event.tsx` | Fetch `placeholderEvent` content, use it |

### 6. Data flow

```
TodayScreen / ProfileScreen:
  useTodayPage() / useProfilePage() → page.data
  → destructure { title, subtitle, loadingText, ctaLabel, ... }
  → render with replacePlaceholders() for dynamic values

Event components:
  useProgramCompleteEvent() / useWeekCompleteEvent() / etc. → content.data
  → destructure { title, message, buttonLabel }
  → render with replacePlaceholders() for dynamic values
```

Events are fetched on mount when the overlay appears. Each event component calls its own hook. No batching needed — 4 separate queries, each small.

### 7. Error handling

- If a CMS document is missing (null), fall back to sensible hardcoded defaults — the same strings currently in the codebase. This keeps the app working while editors set up content.
- If fetching fails, the query returns stale data or null — same fallback logic applies.
- The `replacePlaceholders()` utility preserves unrecognized tokens as-is (e.g., `{unknown}` stays `{unknown}`), so no broken UIs from mismatched keys.

### 8. Files excluded

- `compute-day.ts` — format strings like `"Week {n}"` remain hardcoded for now
- Tab labels ("Today", "Profile") in `app-tabs.tsx` — excluded (navigation structure)
- Placeholder text in input components (`number-input.tsx`, `quiz-step.tsx`) — excluded unless explicitly requested
- `screen-shell.tsx` defaults ("Get Started", "Continue", "Back") — excluded (onboarding flow, separate concern)
