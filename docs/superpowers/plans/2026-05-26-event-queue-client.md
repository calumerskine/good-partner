# Event Queue Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Client-side system to consume `user_event_queue` events, map them to UI components via a registry, and display them sequentially in the Today screen.

**Architecture:** React Query hooks fetch events from Supabase. An `EventQueueConsumer` orchestrator sequences them. A registry maps `event_type` strings to components. Events are displayed as an overlay within the Today screen — no new navigation routes.

**Tech Stack:** React Native, TypeScript, React Query, Supabase, NativeWind

---

### Task 1: Event Types and API Layer

**Files:**
- Create: `good-partner/src/utils/supabase/types/event-queue.ts`
- Create: `good-partner/src/utils/supabase/api/event-queue.ts`
- Create: `good-partner/src/hooks/use-event-queue.ts`

- [ ] **Step 1: Create event types file**

```typescript
import type { Database } from './database'

export type EventType = 'action_complete' | 'week_complete' | 'program_complete'

export type ActionCompletePayload = {
  program_id: number
  day_number: number
  action_id: string
}

export type WeekCompletePayload = {
  program_name: string
  week_number: number
}

export type ProgramCompletePayload = {
  program_name: string
}

export type EventPayload = ActionCompletePayload | WeekCompletePayload | ProgramCompletePayload

export type EventQueueItem = Database['public']['Tables']['user_event_queue']['Row']
```

- [ ] **Step 2: Create API functions**

```typescript
import { supabase } from '@/utils/supabase/client'

export const eventQueueQueryKey = ['event-queue'] as const

export async function fetchEventQueue() {
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) return []

  const { data, error } = await supabase
    .from('user_event_queue')
    .select('*')
    .is('processed_at', null)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function acknowledgeEvent(id: string) {
  const { error } = await supabase
    .from('user_event_queue')
    .update({ processed_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}
```

- [ ] **Step 3: Create React Query hooks**

```typescript
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { eventQueueQueryKey, fetchEventQueue, acknowledgeEvent } from '@/utils/supabase/api/event-queue'
import { userProgressQueryKey } from '@/utils/supabase/api/user-progress'

export function useEventQueue() {
  return useQuery({
    queryKey: eventQueueQueryKey,
    queryFn: fetchEventQueue,
  })

export function useAcknowledgeEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: acknowledgeEvent,
    onSuccess: () => {
      queryClient.invalidateQueries(eventQueueQueryKey)
      queryClient.invalidateQueries(userProgressQueryKey)
    },
  })
}
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 5: Commit**

```bash
git add good-partner/src/utils/supabase/types/event-queue.ts \
       good-partner/src/utils/supabase/api/event-queue.ts \
       good-partner/src/hooks/use-event-queue.ts
git commit -m "feat: add event queue types, API, and hooks"
```

---

### Task 2: Event Registry and Shared Types

**Files:**
- Create: `good-partner/src/components/events/event-registry.tsx`
- Create: `good-partner/src/components/events/event-screen-props.ts`

- [ ] **Step 1: Create shared event screen props**

```typescript
import type { ComponentType } from 'react'
import type { EventQueueItem } from '@/utils/supabase/types/event-queue'

export type EventScreenProps = {
  event: EventQueueItem
  onDismiss: () => void
  isLast: boolean
}

export type EventComponent = ComponentType<EventScreenProps>
```

- [ ] **Step 2: Create event registry**

```tsx
import type { ComponentType } from 'react'
import { ThemedText } from '@/components/themed-text'
import type { EventType, EventQueueItem } from '@/utils/supabase/types/event-queue'
import type { EventScreenProps } from './event-screen-props'
import { ActionCompleteEvent } from './action-complete-event'
import { WeekCompleteEvent } from './week-complete-event'
import { ProgramCompleteEvent } from './program-complete-event'

function PlaceholderEvent({ event }: EventScreenProps) {
  return (
    <ThemedText>Unknown event: {event.event_type}</ThemedText>
  )
}

const EVENT_REGISTRY: Record<EventType, ComponentType<EventScreenProps>> = {
  action_complete: ActionCompleteEvent,
  week_complete: WeekCompleteEvent,
  program_complete: ProgramCompleteEvent,
}

export function getEventComponent(type: string): ComponentType<EventScreenProps> {
  return EVENT_REGISTRY[type as EventType] ?? PlaceholderEvent
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: errors about missing component imports (ActionCompleteEvent, etc.) — that's expected, they'll be created in the next task.

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/components/events/event-registry.tsx \
       good-partner/src/components/events/event-screen-props.ts
git commit -m "feat: add event registry and shared props"
```

---

### Task 3: Event Screen Components

**Files:**
- Create: `good-partner/src/components/events/action-complete-event.tsx`
- Create: `good-partner/src/components/events/week-complete-event.tsx`
- Create: `good-partner/src/components/events/program-complete-event.tsx`
- Create: `good-partner/src/components/events/placeholder-event.tsx`

- [ ] **Step 1: Create action complete event**

```tsx
import { View } from 'react-native'
import { CheckCircle } from 'lucide-react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'

export function ActionCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  return (
    <View className="flex-1 items-center justify-center gap-6 p-8">
      <CheckCircle size={64} color="#22c55e" />
      <ThemedText type="subtitle">Action Complete!</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
        You've marked today's action as done.
      </ThemedText>
      <Button onPress={onDismiss}>
        {isLast ? 'Back to Today' : 'Continue'}
      </Button>
    </View>
  )
}
```

- [ ] **Step 2: Create week complete event**

```tsx
import { View } from 'react-native'
import { Trophy } from 'lucide-react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'
import type { WeekCompletePayload } from '@/utils/supabase/types/event-queue'

export function WeekCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  const payload = event.payload as WeekCompletePayload
  const { week_number: weekNumber, program_name: programName } = payload

  return (
    <View className="flex-1 items-center justify-center gap-6 p-8">
      <Trophy size={64} color="#f59e0b" />
      <ThemedText type="subtitle">Week {weekNumber} Complete!</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
        You've finished week {weekNumber} of {programName}. Great work staying consistent!
      </ThemedText>
      <Button onPress={onDismiss}>
        {isLast ? 'Back to Today' : 'Continue'}
      </Button>
    </View>
  )
}
```

- [ ] **Step 3: Create program complete event**

```tsx
import { View } from 'react-native'
import { Award } from 'lucide-react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'
import type { ProgramCompletePayload } from '@/utils/supabase/types/event-queue'

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload
  const programName = payload.program_name

  return (
    <View className="flex-1 items-center justify-center gap-6 p-8">
      <Award size={80} color="#8b5cf6" />
      <ThemedText type="subtitle">Program Complete!</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
        Congratulations! You've completed {programName}. Reflect on how far you've come.
      </ThemedText>
      <Button onPress={onDismiss}>Back to Today</Button>
    </View>
  )
}
```

- [ ] **Step 4: Create placeholder event**

```tsx
import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'

export function PlaceholderEvent({ event, onDismiss }: EventScreenProps) {
  return (
    <View className="flex-1 items-center justify-center gap-4 p-8">
      <ThemedText type="subtitle">Unknown Event</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark">
        [Unknown event type: {event.event_type}]
      </ThemedText>
      <Button onPress={onDismiss}>Dismiss</Button>
    </View>
  )
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 6: Commit**

```bash
git add good-partner/src/components/events/action-complete-event.tsx \
       good-partner/src/components/events/week-complete-event.tsx \
       good-partner/src/components/events/program-complete-event.tsx \
       good-partner/src/components/events/placeholder-event.tsx
git commit -m "feat: add event screen components"
```

---

### Task 4: Event Queue Consumer (Orchestrator)

**Files:**
- Create: `good-partner/src/components/events/event-queue-consumer.tsx`

- [ ] **Step 1: Create the consumer orchestrator**

```tsx
import { useState } from 'react'
import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useEventQueue, useAcknowledgeEvent } from '@/hooks/use-event-queue'
import { getEventComponent } from './event-registry'

type EventQueueConsumerProps = {
  onComplete: () => void
}

export function EventQueueConsumer({ onComplete }: EventQueueConsumerProps) {
  const { data: serverEvents, isLoading } = useEventQueue()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set())
  const acknowledge = useAcknowledgeEvent()

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText>Loading events…</ThemedText>
      </View>
    )
  }

  const events = serverEvents?.filter(e => !acknowledgedIds.has(e.id)) ?? []

  if (events.length === 0 || currentIndex >= events.length) {
    return null
  }

  const event = events[currentIndex]
  const EventComponent = getEventComponent(event.event_type)
  const isLast = currentIndex + 1 >= events.length

  return (
    <EventComponent
      event={event}
      onDismiss={() => {
        setAcknowledgedIds(prev => {
          const next = new Set(prev)
          next.add(event.id)
          return next
        })

        acknowledge.mutate(event.id, {
          onSuccess: () => {
            if (isLast) {
              onComplete()
            } else {
              setCurrentIndex(currentIndex + 1)
            }
          },
          onError: () => {
            setAcknowledgedIds(prev => {
              const next = new Set(prev)
              next.delete(event.id)
              return next
            })
          },
        })
      }}
      isLast={isLast}
    />
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add good-partner/src/components/events/event-queue-consumer.tsx
git commit -m "feat: add event queue consumer orchestrator"
```

---

### Task 5: Integrate into Today Screen

**Files:**
- Modify: `good-partner/src/app/today.tsx`

- [ ] **Step 1: Add action completion mutation and event consumer**

Insert a `useMutation` for the "Mark as complete" button and conditionally render `EventQueueConsumer` when there are pending events.

```tsx
import { useMutation, useQueryClient } from 'react-query'
import { supabase } from '@/utils/supabase/client'
import { EventQueueConsumer } from '@/components/events/event-queue-consumer'
import { userProgressQueryKey } from '@/utils/supabase/api/user-progress'
import { eventQueueQueryKey } from '@/utils/supabase/api/event-queue'
```

Add state and mutation inside the component:

```tsx
const [showEvents, setShowEvents] = useState(false)
const queryClient = useQueryClient()

const completeAction = useMutation({
  mutationFn: async () => {
    if (!progress) return
    const { error } = await supabase.from('user_action_completions').insert({
      user_id: (await supabase.auth.getSession()).data.session?.user.id ?? '',
      program_id: progress.programId,
      day_number: progress.completedActions + 1,
      action_id: progress.todayActionId ?? '',
    })
    if (error) throw error
  },
  retry: 2,
  onSuccess: () => {
    queryClient.invalidateQueries(userProgressQueryKey)
    queryClient.invalidateQueries(eventQueueQueryKey)
    setShowEvents(true)
  },
  onError: () => {
    // Mutation will auto-retry up to 2 times on transient failures.
    // If all retries fail, the button re-enables so the user can tap again.
  },
})
```

Replace the empty `onPress` on the Button:

```tsx
<Button onPress={() => completeAction.mutate()} loading={completeAction.isLoading}>
  Mark as complete
</Button>
```

Conditionally render the event consumer overlay at the end (when `showEvents` is true and consumer returns null, reset `showEvents`):

```tsx
{showEvents && (
  <View className="absolute inset-0 bg-canvas dark:bg-canvas-dark">
    <EventQueueConsumer
      onComplete={() => setShowEvents(false)}
    />
  </View>
)}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add good-partner/src/app/today.tsx
git commit -m "feat: integrate event queue into today screen"
```

---

### Verification

- [ ] `npx tsc --noEmit` passes in `good-partner/`
- [ ] Event types match the Supabase `user_event_queue` table schema
- [ ] Registry returns correct component for each `event_type`
- [ ] Consumer fetches unprocessed events and sequences them correctly
- [ ] Acknowledge mutation sets `processed_at` and invalidates queries
- [ ] After all events dismissed, user returns to normal Today view
