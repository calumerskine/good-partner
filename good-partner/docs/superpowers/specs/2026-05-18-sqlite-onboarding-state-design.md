# SQLite Local Onboarding State

**Date:** 2026-05-18
**Status:** Approved

## Goal

Persist onboarding progress locally for new users who have not yet created a remote account. On app load, if no Supabase session exists, the app reads from SQLite to resume the user at their last step with their previous answers intact.

## Schema

```sql
CREATE TABLE IF NOT EXISTS user_onboarding_state (
    id TEXT PRIMARY KEY,       -- Locally generated UUID
    current_step TEXT NOT NULL, -- Step identifier from Sanity/app config
    answers TEXT,              -- JSON string of full Record<string, any>
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

At most one row exists at any time.

## File Structure

```
src/utils/sqlite/
  client.ts          — opens good-partner.db, runs migration, exports SQLiteDatabase
  onboarding.ts      — CRUD: get, upsert, clear for user_onboarding_state

src/hooks/
  use-onboarding-state.ts   — React hook wrapping the above
```

`SQLiteProvider` wraps the app at the root layout level (`src/app/_layout.tsx`).

## Hook Interface

```ts
{
  state: { id: string; currentStep: string; answers: Record<string, any> } | null
  isLoading: boolean
  error: Error | null
  saveState: (currentStep: string, answers: Record<string, any>) => Promise<void>
  clearState: () => Promise<void>
}
```

## Data Flow

1. `SQLiteProvider` opens `good-partner.db` and runs `CREATE TABLE IF NOT EXISTS` migration on first open.
2. `use-onboarding-state` queries the single row.
3. If a row exists, the wizard initialises with `currentStep` and `answers` from SQLite.
4. If no row, the wizard starts fresh; a UUID is generated on the first `saveState` call.
5. On every `onAnswer`, the wizard calls `saveState` — INSERT OR REPLACE keeps the row current.
6. On account creation, `clearState` deletes the row.

## Error Handling

- **DB open/migration failure:** surfaced via `error` on the hook; onboarding screen reuses its existing error path.
- **Write failures:** log and swallow — losing a single answer write is recoverable.
- **JSON parse errors on read:** treat as missing state, start fresh.

## Out of Scope

- Supabase session loading (not yet started)
- Syncing local state to remote on account creation
- Multiple onboarding state rows / multi-user local profiles
