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

export function getEventComponent(type: string): ComponentType<EventScreenProps> {
  return EVENT_REGISTRY[type as EventType] ?? PlaceholderEvent
}
