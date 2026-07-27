# Event Queue System Design

## Overview

An event queue that fires when users complete actions, enabling the app to display sequential celebration modals, milestone screens, and completion states. Events are generated server-side via a PG trigger and consumed by the client in order.

## Tables

### `user_event_queue`

| Column | Type | Description |
|---|---|---|
| `id` | `uuid PK default gen_random_uuid()` | Primary key |
| `user_id` | `uuid FK → profiles(id) ON DELETE CASCADE` | Event owner |
| `event_type` | `text` | One of: `action_complete`, `week_complete`, `program_complete` |
| `payload` | `jsonb default '{}'` | Context for the app view |
| `created_at` | `timestamptz default now()` | When queued |
| `processed_at` | `timestamptz nullable` | When client consumed it |

RLS: users can `SELECT` and `UPDATE` own rows only (via `user_id = auth.uid()`).

## Event Payloads

| Event Type | Payload |
|---|---|
| `action_complete` | `{ program_id, day_number, action_id }` |
| `week_complete` | `{ program_name, week_number }` |
| `program_complete` | `{ program_name }` |

## Trigger Logic

Fires `AFTER INSERT` on `user_action_completions`. Single transaction:

```
fetch program from user_programs (active, matching user_id + program_id)
if not found → exit

if day_number >= total_days (program complete):
    insert program_complete event only
    update user_programs → status = 'completed', completed_at = now()
else:
    insert action_complete event
    if day_number % 5 == 0:
        insert week_complete event with week_number = day_number / 5
    update user_programs → current_day += 1
```

Rationale for suppressing `action_complete` and `week_complete` at program completion: showing two intermediate modals before the final completion screen would be a poor UX.

## Weeks and Actions

- 5 actions per week, 4 weeks per program = 20 actions total
- `day_number` is the sequential action index (1-20)
- Week derivation: `ceil(day_number / 5)`
- Week boundary: `day_number % 5 == 0` marks the last action in a week
- The existing `user_programs.total_days` default changes from 28 to 20

## Client Flow

1. Insert a row into `user_action_completions`
2. Fetch `user_event_queue WHERE processed_at IS NULL ORDER BY created_at ASC`
3. Map each `event_type` to a UI screen/modal
4. Process events sequentially (one at a time, user dismisses each)
5. Update `processed_at = now()` on dismiss
6. Optionally use Supabase Realtime for instant delivery

## Migration

Changes are combined into the existing `20260521000001_initial_schema.sql` migration:
- Add `user_event_queue` table + RLS
- Add `process_action_completion_events()` function
- Add `on_action_completed` trigger
- Update `user_programs.total_days` default to 20
