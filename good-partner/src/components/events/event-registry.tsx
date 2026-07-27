import type { ComponentType } from 'react'
import { ThemedText } from '@/components/themed-text'
import type { EventType } from '@/utils/supabase/types/event-queue'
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

/**
 * Renders the screen for an event type. Callers must not resolve the component
 * themselves — holding a component in a render-scoped variable makes React
 * treat it as a freshly declared component and reset its state each render.
 */
export function EventScreen(props: EventScreenProps) {
  const Screen = EVENT_REGISTRY[props.event.event_type as EventType] ?? PlaceholderEvent
  return <Screen {...props} />
}
