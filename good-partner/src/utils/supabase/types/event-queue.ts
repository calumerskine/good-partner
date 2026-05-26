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
