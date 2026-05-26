import type { ComponentType } from 'react'
import type { EventQueueItem } from '@/utils/supabase/types/event-queue'

export type EventScreenProps = {
  event: EventQueueItem
  onDismiss: () => void
  isLast: boolean
}

export type EventComponent = ComponentType<EventScreenProps>
